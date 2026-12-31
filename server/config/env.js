import crypto from 'node:crypto'

let ephemeralDevJwtSecret = null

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

export function getJwtSecret(env = process.env) {
  const configured = typeof env.JWT_SECRET === 'string' ? env.JWT_SECRET.trim() : ''
  if (env.NODE_ENV === 'production') {
    if (!configured || configured.length < 32) {
      throw new Error(
        'JWT_SECRET environment variable must be set (minimum 32 characters) in production.'
      )
    }
    return configured
  }

  if (configured) {
    if (configured.length < 16) {
      throw new Error(
        'JWT_SECRET must be at least 16 characters when configured (32+ recommended).'
      )
    }
    return configured
  }

  if (!ephemeralDevJwtSecret) {
    ephemeralDevJwtSecret = crypto.randomBytes(32).toString('hex')
    console.warn(
      '[MediQueue Auth] JWT_SECRET is not set; generated an ephemeral in-memory secret for this process.'
    )
  }
  return ephemeralDevJwtSecret
}

export function parseCorsOrigins(env = process.env) {
  const raw = typeof env.CORS_ORIGIN === 'string' ? env.CORS_ORIGIN.trim() : ''
  if (env.NODE_ENV === 'production') {
    if (!raw) {
      throw new Error('CORS_ORIGIN environment variable must be set in production.')
    }
    const origins = raw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
    if (origins.length === 0 || origins.includes('*')) {
      throw new Error(
        'CORS_ORIGIN must list explicit allowed origin(s) and cannot contain "*" in production.'
      )
    }
    return origins.length === 1 ? origins[0] : origins
  }

  const fallback = 'http://localhost:5173'
  const effective = raw || fallback
  const list = effective
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  return list.length === 1 ? list[0] : list
}

export function validateServerEnv(env = process.env) {
  return {
    mongoUri: resolveMongoUri(env),
    jwtSecret: getJwtSecret(env),
    corsOrigins: parseCorsOrigins(env),
  }
}
