import express from 'express'
import { getDbConnectionState } from '../config/db.js'
import { sendOk } from '../utils/httpErrors.js'

const router = express.Router()

router.get('/', (_req, res) => {
  const dbState = getDbConnectionState()
  return sendOk(res, {
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
    dbState: dbState.label,
    dbConnected: dbState.connected,
    timestamp: new Date().toISOString(),
  })
})

export default router
