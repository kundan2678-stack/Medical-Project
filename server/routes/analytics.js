import express from 'express'
import { computeClinicAnalytics } from '../../src/utils/analyticsRules.js'
import { getTodayIso } from '../../src/utils/dateHelpers.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { Appointment, Department, Doctor, Patient, QueueToken } from '../models/index.js'
import { AppError, asyncHandler, sendOk } from '../utils/httpErrors.js'

const router = express.Router()
const VALID_RANGES = new Set(['today', '7d', 'all'])

router.get(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const range = req.query.range ? String(req.query.range) : 'all'
    if (!VALID_RANGES.has(range)) {
      throw new AppError(400, 'Range must be one of today, 7d, or all.', 'VALIDATION_ERROR', {
        range: 'Range must be one of today, 7d, or all.',
      })
    }

    const [appointments, queueTokens, doctors, departments, patients] = await Promise.all([
      Appointment.find({}, { _id: 0 }).lean(),
      QueueToken.find({}, { _id: 0 }).lean(),
      Doctor.find({}, { _id: 0 }).lean(),
      Department.find({}, { _id: 0 }).lean(),
      Patient.find({}, { _id: 0 }).lean(),
    ])

    const analytics = computeClinicAnalytics({
      appointments,
      queueTokens,
      doctors,
      departments,
      patients,
      todayIso: getTodayIso(new Date()),
      range,
    })

    return sendOk(res, analytics)
  })
)

export default router
