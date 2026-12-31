import express from 'express'
import { rateLimit } from 'express-rate-limit'
import {
  normalizeEmail,
  normalizePersonName,
  parseValidPatientAge,
  validateLoginInput,
  validatePatientRegistrationInput,
} from '../../src/utils/validation.js'
import { runAtomicOperation } from '../config/db.js'
import {
  requireAuth,
  resolveAuthenticatedDoctor,
  resolveAuthenticatedPatient,
} from '../middleware/auth.js'
import { Patient, User } from '../models/index.js'
import {
  hashPassword,
  signAuthToken,
  validatePasswordBytes,
  verifyPassword,
} from '../utils/auth.js'
import { AppError, asyncHandler, sendOk, stripMongoFields } from '../utils/httpErrors.js'
import { createEntityId } from '../utils/idGenerator.js'

const router = express.Router()

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: 'Too many sign-in attempts. Please wait a few minutes and try again.',
    code: 'RATE_LIMITED',
  },
})

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: 'Too many registration attempts. Please try again later.',
    code: 'RATE_LIMITED',
  },
})

router.post(
  '/register',
  registerLimiter,
  asyncHandler(async (req, res) => {
    const { name, email, password, age, phone, gender } = req.body ?? {}
    const inputCheck = validatePatientRegistrationInput({
      name,
      email,
      password,
      age,
      phone,
      gender,
    })
    if (!inputCheck.ok) {
      throw new AppError(
        400,
        inputCheck.error,
        'VALIDATION_ERROR',
        inputCheck.fieldErrors
      )
    }

    const byteCheck = validatePasswordBytes(password)
    if (!byteCheck.ok) {
      throw new AppError(400, byteCheck.error, 'VALIDATION_ERROR', {
        password: byteCheck.error,
      })
    }

    const normalizedEmail = normalizeEmail(email)
    const normalizedName = normalizePersonName(name)
    const existingUser = await User.findOne({ email: normalizedEmail }).lean()
    if (existingUser) {
      throw new AppError(
        409,
        'An account with this email address already exists.',
        'EMAIL_IN_USE'
      )
    }

    const passwordHash = await hashPassword(password)
    const nowIso = new Date().toISOString()
    const userId = createEntityId('usr')
    const patientId = createEntityId('pat')

    const { user, patient } = await runAtomicOperation({
      label: 'registerPatient',
      execute: async (session, state) => {
        const opts = session ? { session } : {}
        const [createdUser] = await User.create(
          [
            {
              id: userId,
              name: normalizedName,
              email: normalizedEmail,
              passwordHash,
              role: 'PATIENT',
              doctorId: null,
              isActive: true,
              createdAt: nowIso,
              updatedAt: nowIso,
            },
          ],
          opts
        )
        if (!session) state.createdUserId = userId

        const [createdPatient] = await Patient.create(
          [
            {
              id: patientId,
              userId,
              name: normalizedName,
              age: parseValidPatientAge(age),
              phone: phone.trim(),
              gender,
              isWalkIn: false,
              createdAt: nowIso,
            },
          ],
          opts
        )

        return {
          user: stripMongoFields(createdUser),
          patient: stripMongoFields(createdPatient),
        }
      },
      rollback: async (state) => {
        if (state.createdUserId) {
          await User.deleteOne({ id: state.createdUserId })
        }
      },
    })

    const token = signAuthToken(user)
    return sendOk(res, { token, user, patient }, 201)
  })
)

router.post(
  '/login',
  loginLimiter,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body ?? {}
    const check = validateLoginInput({ email, password })
    if (!check.ok) {
      throw new AppError(400, check.error, 'VALIDATION_ERROR', check.fieldErrors)
    }

    const normalizedEmail = normalizeEmail(email)
    const userDoc = await User.findOne({ email: normalizedEmail })
      .select('+passwordHash')
      .lean()

    const validPassword = userDoc
      ? await verifyPassword(password, userDoc.passwordHash)
      : false

    if (!userDoc || !validPassword) {
      throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS')
    }

    if (!userDoc.isActive) {
      throw new AppError(
        403,
        'Your account has been deactivated. Please contact the clinic administrator.',
        'ACCOUNT_DISABLED'
      )
    }

    const user = {
      ...stripMongoFields(userDoc),
      role: String(userDoc.role).toUpperCase(),
    }
    const [patient, doctor] = await Promise.all([
      resolveAuthenticatedPatient(user),
      resolveAuthenticatedDoctor(user),
    ])

    const token = signAuthToken(user)
    return sendOk(res, { token, user, patient, doctor })
  })
)

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const [patient, doctor] = await Promise.all([
      resolveAuthenticatedPatient(req.user),
      resolveAuthenticatedDoctor(req.user),
    ])
    return sendOk(res, {
      user: req.user,
      patient,
      doctor,
    })
  })
)

router.post('/logout', (_req, res) => {
  return sendOk(res, { loggedOut: true })
})

export default router
