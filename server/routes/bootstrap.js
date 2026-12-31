import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import { fetchScopedBootstrapSnapshot } from '../services/clinicDataService.js'
import { asyncHandler, sendOk } from '../utils/httpErrors.js'

const router = express.Router()

router.get(
  '/bootstrap',
  requireAuth,
  asyncHandler(async (req, res) => {
    const snapshot = await fetchScopedBootstrapSnapshot(req.user)
    return sendOk(res, snapshot)
  })
)

export default router
