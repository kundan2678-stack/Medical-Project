import dns from 'node:dns'
import mongoose from 'mongoose'

if (process.env.NODE_ENV !== 'production') {
  dns.setServers(['8.8.8.8', '1.1.1.1'])
}

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

export function resolveMongoUri(env = process.env) {
  const configured = typeof env.MONGODB_URI === 'string' ? env.MONGODB_URI.trim() : ''
  if (configured) {
    return configured
  }

  if (env.NODE_ENV === 'production') {
    throw new Error('MONGODB_URI environment variable must be set in production.')
  }

  console.warn(
    '[MediQueue DB] MONGODB_URI is not set; using local fallback mongodb://127.0.0.1:27017/mediqueue'
  )
  return 'mongodb://127.0.0.1:27017/mediqueue'
}

export function getDbConnectionState() {
  const readyState = mongoose.connection.readyState
  return {
    readyState,
    label: READY_STATE_LABELS[readyState] ?? 'unknown',
    connected: readyState === 1,
    host: mongoose.connection.host || null,
    name: mongoose.connection.name || null,
  }
}

export async function connectDB(uriOverride) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection
  }
  const uri = uriOverride || resolveMongoUri()
  await mongoose.connect(uri)
  return mongoose.connection
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}

export function supportsTransactions() {
  if (mongoose.connection.readyState !== 1) return false
  const topologyType = mongoose.connection.client?.topology?.description?.type
  return topologyType === 'ReplicaSetWithPrimary' || topologyType === 'Sharded'
}

/**
 * Runs a multi-collection write inside a MongoDB transaction when connected to a
 * replica set / Atlas cluster, or falls back to sequential writes with explicit
 * compensating rollback on standalone MongoDB instances.
 */
export async function runAtomicOperation({ execute, rollback, label = 'database operation' }) {
  if (supportsTransactions()) {
    const session = await mongoose.startSession()
    try {
      let result
      await session.withTransaction(async () => {
        result = await execute(session, {})
      })
      return result
    } catch (err) {
      const isUnsupportedTxn =
        err?.code === 20 ||
        err?.codeName === 'IllegalOperation' ||
        /Transaction numbers are only allowed/i.test(String(err?.message ?? ''))
      if (!isUnsupportedTxn) {
        throw err
      }
      console.warn(
        `[MediQueue DB] Transactions unsupported for ${label}; using compensating rollback.`
      )
    } finally {
      await session.endSession()
    }
  }

  const state = {}
  try {
    return await execute(null, state)
  } catch (err) {
    if (typeof rollback === 'function') {
      try {
        await rollback(state, err)
      } catch (rollbackErr) {
        const message = `${err.message} Compensating rollback failed for ${label}: ${rollbackErr.message}`
        const partialErr = new Error(message)
        partialErr.statusCode = 500
        partialErr.code = 'PARTIAL_WRITE'
        partialErr.cause = err
        partialErr.rollbackError = rollbackErr.message
        throw partialErr
      }
    }
    throw err
  }
}
