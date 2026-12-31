import express from 'express'
import { fetchBootstrapSnapshot, resetDatabase } from '../seed/seedDatabase.js'
import { asyncHandler, sendOk } from '../utils/httpErrors.js'

const router = express.Router()

router.get(
  '/bootstrap',
  asyncHandler(async (_req, res) => {
    const snapshot = await fetchBootstrapSnapshot()
    return sendOk(res, snapshot)
  })
)

router.post(
  '/demo/reset',
  asyncHandler(async (_req, res) => {
    const snapshot = await resetDatabase(new Date())
    return sendOk(res, snapshot)
  })
)

export default router
