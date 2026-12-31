import express from 'express'
import {
  MAX_CONSULTATION_FEE,
  MAX_EXPERIENCE_YEARS,
  MIN_CONSULTATION_FEE,
  MIN_EXPERIENCE_YEARS,
  normalizeEmail,
  normalizePersonName,
  parseStrictInteger,
  validateDoctorInput,
  validateStaffUserInput,
} from '../../src/utils/validation.js'
import { runAtomicOperation } from '../config/db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { Department, Doctor, User } from '../models/index.js'
import { hashPassword, validatePasswordBytes } from '../utils/auth.js'
import { AppError, asyncHandler, sendOk, stripMongoFields } from '../utils/httpErrors.js'
import { createEntityId } from '../utils/idGenerator.js'

const router = express.Router()

router.use(requireAuth, requireRole('ADMIN'))

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const users = await User.find({}, { _id: 0, passwordHash: 0 })
      .sort({ role: 1, name: 1, id: 1 })
      .lean()
    return sendOk(res, users)
  })
)

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, email, password, role, doctorId, doctorProfile } = req.body ?? {}
    const staffCheck = validateStaffUserInput({ name, email, password, role })
    if (!staffCheck.ok) {
      throw new AppError(
        400,
        staffCheck.error,
        'VALIDATION_ERROR',
        staffCheck.fieldErrors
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
    const normalizedRole = role.trim().toUpperCase()
    const existingUser = await User.findOne({ email: normalizedEmail }).lean()
    if (existingUser) {
      throw new AppError(
        409,
        `An account with email "${normalizedEmail}" already exists.`,
        'EMAIL_IN_USE'
      )
    }

    let resolvedDoctorId = null
    let newDoctorPayload = null
    let syncExistingDoctorEmail = false
    let existingDoctorSnapshot = null

    if (normalizedRole === 'DOCTOR') {
      if (doctorId) {
        const existingDoc = await Doctor.findOne({ id: doctorId }, { _id: 0 }).lean()
        if (!existingDoc) {
          throw new AppError(404, 'Selected doctor profile could not be found.', 'NOT_FOUND')
        }
        const alreadyLinked = await User.findOne({
          doctorId: existingDoc.id,
        }).lean()
        if (alreadyLinked) {
          throw new AppError(
            409,
            `${existingDoc.name} is already linked to another staff account.`,
            'DOCTOR_ALREADY_LINKED'
          )
        }
        if (existingDoc.email.trim().toLowerCase() !== normalizedEmail) {
          const emailInUseByOtherDoctor = await Doctor.findOne({
            id: { $ne: existingDoc.id },
            email: normalizedEmail,
          }).lean()
          if (emailInUseByOtherDoctor) {
            throw new AppError(
              409,
              `Another doctor already uses email "${normalizedEmail}".`,
              'DUPLICATE_DOCTOR_EMAIL'
            )
          }
          syncExistingDoctorEmail = true
          existingDoctorSnapshot = { ...existingDoc }
        }
        resolvedDoctorId = existingDoc.id
      } else if (doctorProfile && typeof doctorProfile === 'object') {
        const docPayload = {
          name: normalizedName,
          email: normalizedEmail,
          specialty: doctorProfile.specialty,
          experience: doctorProfile.experience,
          consultationFee: doctorProfile.consultationFee,
          departmentId: doctorProfile.departmentId,
          available: doctorProfile.available,
          profileImage: doctorProfile.profileImage,
        }
        const docCheck = validateDoctorInput(docPayload)
        if (!docCheck.ok) {
          throw new AppError(
            400,
            docCheck.error,
            'VALIDATION_ERROR',
            docCheck.fieldErrors
          )
        }
        const dept = await Department.findOne({ id: doctorProfile.departmentId }).lean()
        if (!dept) {
          throw new AppError(400, 'Selected department does not exist.', 'INVALID_DEPARTMENT', {
            departmentId: 'Selected department does not exist.',
          })
        }
        const duplicateDoc = await Doctor.findOne({ email: normalizedEmail }).lean()
        if (duplicateDoc) {
          throw new AppError(
            409,
            `A doctor with email "${normalizedEmail}" already exists.`,
            'DUPLICATE_DOCTOR_EMAIL'
          )
        }
        resolvedDoctorId = createEntityId('doc')
        newDoctorPayload = {
          id: resolvedDoctorId,
          name: normalizedName,
          email: normalizedEmail,
          specialty: normalizePersonName(doctorProfile.specialty),
          experience: parseStrictInteger(doctorProfile.experience, {
            min: MIN_EXPERIENCE_YEARS,
            max: MAX_EXPERIENCE_YEARS,
          }),
          consultationFee: parseStrictInteger(doctorProfile.consultationFee, {
            min: MIN_CONSULTATION_FEE,
            max: MAX_CONSULTATION_FEE,
          }),
          available:
            doctorProfile.available === undefined
              ? true
              : doctorProfile.available,
          departmentId: doctorProfile.departmentId,
          profileImage:
            typeof doctorProfile.profileImage === 'string'
              ? doctorProfile.profileImage.trim()
              : '',
          schedules: [],
          createdAt: new Date().toISOString(),
        }
      } else {
        const emailDoctor = await Doctor.findOne({ email: normalizedEmail }).lean()
        if (emailDoctor) {
          const alreadyLinked = await User.findOne({ doctorId: emailDoctor.id }).lean()
          if (alreadyLinked) {
            throw new AppError(
              409,
              `${emailDoctor.name} is already linked to another staff account.`,
              'DOCTOR_ALREADY_LINKED'
            )
          }
          resolvedDoctorId = emailDoctor.id
        }
      }
    }

    const passwordHash = await hashPassword(password)
    const nowIso = new Date().toISOString()
    const userId = createEntityId('usr')

    const created = await runAtomicOperation({
      label: `createStaffUser(${normalizedEmail})`,
      execute: async (session, state) => {
        const opts = session ? { session } : {}
        let createdDoctor = null

        if (newDoctorPayload) {
          const [doc] = await Doctor.create([newDoctorPayload], opts)
          if (!session) state.createdDoctorId = newDoctorPayload.id
          createdDoctor = stripMongoFields(doc)
        } else if (syncExistingDoctorEmail && existingDoctorSnapshot) {
          await Doctor.updateOne(
            { id: existingDoctorSnapshot.id },
            { $set: { email: normalizedEmail } },
            opts
          )
          if (!session) state.previousDoctorEmail = { id: existingDoctorSnapshot.id, email: existingDoctorSnapshot.email }
        }

        const [createdUser] = await User.create(
          [
            {
              id: userId,
              name: normalizedName,
              email: normalizedEmail,
              passwordHash,
              role: normalizedRole,
              doctorId: resolvedDoctorId,
              isActive: true,
              createdAt: nowIso,
              updatedAt: nowIso,
            },
          ],
          opts
        )

        return {
          user: stripMongoFields(createdUser),
          doctor: createdDoctor,
        }
      },
      rollback: async (state) => {
        if (state.createdDoctorId) {
          await Doctor.deleteOne({ id: state.createdDoctorId })
        }
        if (state.previousDoctorEmail) {
          await Doctor.updateOne(
            { id: state.previousDoctorEmail.id },
            { $set: { email: state.previousDoctorEmail.email } }
          )
        }
      },
    })

    return sendOk(res, created.user, 201, {
      ...(created.doctor ? { doctor: created.doctor } : {}),
    })
  })
)

router.patch(
  '/:id/status',
  asyncHandler(async (req, res) => {
    const userId = req.params.id
    if (typeof req.body?.isActive !== 'boolean') {
      throw new AppError(
        400,
        'Request body must include boolean "isActive".',
        'VALIDATION_ERROR',
        { isActive: 'Request body must include boolean "isActive".' }
      )
    }

    if (userId === req.user.id && !req.body.isActive) {
      throw new AppError(
        409,
        'You cannot deactivate your own currently signed-in administrator account.',
        'SELF_DEACTIVATION_BLOCKED'
      )
    }

    const updated = await User.findOneAndUpdate(
      { id: userId },
      { $set: { isActive: req.body.isActive, updatedAt: new Date().toISOString() } },
      { new: true }
    ).lean()

    if (!updated) {
      throw new AppError(404, 'User account could not be found.', 'NOT_FOUND')
    }

    return sendOk(res, stripMongoFields(updated))
  })
)

export default router
