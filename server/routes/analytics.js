import express from 'express'
import { computeClinicAnalytics } from '../../src/utils/analyticsRules.js'
import { getTodayIso } from '../../src/utils/dateHelpers.js'
import { fetchBootstrapSnapshot } from '../seed/seedDatabase.js'
import { AppError, asyncHandler, sendOk } from '../utils/httpErrors.js'

const router = express.Router()
const VALID_RANGES = new Set(['today', '7d', 'all'])

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const range = req.query.range ? String(req.query.range) : 'all'
    if (!VALID_RANGES.has(range)) {
      throw new AppError(400, 'Range must be one of today, 7d, or all.', 'VALIDATION_ERROR')
    }

    const snapshot = await fetchBootstrapSnapshot()
    const analytics = computeClinicAnalytics({
      appointments: snapshot.appointments,
      queueTokens: snapshot.queueTokens,
      doctors: snapshot.doctors,
      departments: snapshot.departments,
      patients: snapshot.patients,
      todayIso: getTodayIso(new Date()),
      range,
    })

    return sendOk(res, analytics)
  })
)

export default router
