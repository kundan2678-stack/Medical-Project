import express from 'express'
import { ACTIVE_SLOT_STATUSES } from '../../src/utils/appointmentRules.js'
import { getTodayIso } from '../../src/utils/dateHelpers.js'
import {
  MAX_CONSULTATION_FEE,
  MAX_EXPERIENCE_YEARS,
  MAX_SLOT_DURATION,
  MIN_CONSULTATION_FEE,
  MIN_EXPERIENCE_YEARS,
  MIN_SLOT_DURATION,
  normalizeEmail,
  normalizePersonName,
  parseStrictInteger,
  validateDoctorInput,
  validateScheduleSlotsInput,
} from '../../src/utils/validation.js'
import { runAtomicOperation } from '../config/db.js'
import {
  optionalAuth,
  requireAuth,
  requireRole,
  resolveAuthenticatedDoctor,
} from '../middleware/auth.js'
import {
  Appointment,
  Department,
  Doctor,
  QueueToken,
  User,
} from '../models/index.js'
import { AppError, asyncHandler, sendOk, stripMongoFields } from '../utils/httpErrors.js'
import { createEntityId } from '../utils/idGenerator.js'

const router = express.Router()

async function assertDoctorOwnershipIfDoctorRole(req, doctorId) {
  if (req.user?.role !== 'DOCTOR') return
  const ownDoctor = await resolveAuthenticatedDoctor(req.user)
  if (!ownDoctor || ownDoctor.id !== doctorId) {
    throw new AppError(
      403,
      'You can only manage your own doctor availability and schedule.',
      'FORBIDDEN'
    )
  }
}

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const filter = {}
    if (req.query.departmentId) {
      filter.departmentId = String(req.query.departmentId).trim()
    }
    if (req.query.available === 'true') {
      filter.available = true
    } else if (req.query.available === 'false') {
      filter.available = false
    }

    let doctors = await Doctor.find(filter, { _id: 0 })
      .sort({ name: 1, id: 1 })
      .lean()

    const queryText =
      typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : ''
    if (queryText) {
      doctors = doctors.filter(
        (doc) =>
          doc.name.toLowerCase().includes(queryText) ||
          doc.specialty.toLowerCase().includes(queryText)
      )
    }

    const isAuthenticated = Boolean(req.user)
    const normalized = doctors.map((doc) => {
      const sortedSchedules = [...(doc.schedules ?? [])].sort((a, b) =>
        a.date.localeCompare(b.date)
      )
      if (!isAuthenticated) {
        const publicDoc = { ...doc, schedules: sortedSchedules }
        delete publicDoc.email
        return publicDoc
      }
      return {
        ...doc,
        schedules: sortedSchedules,
      }
    })

    return sendOk(res, normalized)
  })
)

router.post(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const body = req.body ?? {}
    const {
      name,
      email,
      specialty,
      experience,
      consultationFee,
      departmentId,
      available = true,
      profileImage = '',
    } = body

    const validation = validateDoctorInput({
      name,
      email,
      specialty,
      experience,
      consultationFee,
      departmentId,
      available,
      profileImage,
    })
    if (!validation.ok) {
      throw new AppError(
        400,
        validation.error,
        'VALIDATION_ERROR',
        validation.fieldErrors
      )
    }

    const department = await Department.findOne({ id: departmentId }).lean()
    if (!department) {
      throw new AppError(400, 'Selected department does not exist.', 'INVALID_DEPARTMENT', {
        departmentId: 'Selected department does not exist.',
      })
    }

    const normalizedEmail = normalizeEmail(email)
    const [existingDoctor, existingUser] = await Promise.all([
      Doctor.findOne({ email: normalizedEmail }).lean(),
      User.findOne({ email: normalizedEmail }).lean(),
    ])

    if (existingDoctor) {
      throw new AppError(
        409,
        `A doctor with email "${email.trim()}" already exists.`,
        'DUPLICATE_DOCTOR_EMAIL'
      )
    }
    if (existingUser) {
      throw new AppError(
        409,
        `Another user account already uses email "${email.trim()}".`,
        'DUPLICATE_USER_EMAIL'
      )
    }

    const created = await Doctor.create({
      id: createEntityId('doc'),
      name: normalizePersonName(name),
      email: normalizedEmail,
      specialty: normalizePersonName(specialty),
      experience: parseStrictInteger(experience, {
        min: MIN_EXPERIENCE_YEARS,
        max: MAX_EXPERIENCE_YEARS,
      }),
      consultationFee: parseStrictInteger(consultationFee, {
        min: MIN_CONSULTATION_FEE,
        max: MAX_CONSULTATION_FEE,
      }),
      available,
      departmentId,
      profileImage: typeof profileImage === 'string' ? profileImage.trim() : '',
      schedules: [],
      createdAt: new Date().toISOString(),
    })

    return sendOk(res, stripMongoFields(created), 201, { warning: null })
  })
)

router.patch(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const doctorId = req.params.id
    const existing = await Doctor.findOne({ id: doctorId }, { _id: 0 }).lean()
    if (!existing) {
      throw new AppError(404, 'Doctor record could not be found.', 'NOT_FOUND')
    }

    const body = req.body ?? {}
    const rawName = body.name === undefined ? existing.name : body.name
    const rawEmail = body.email === undefined ? existing.email : body.email
    const rawSpecialty = body.specialty === undefined ? existing.specialty : body.specialty
    const rawExperience = body.experience === undefined ? existing.experience : body.experience
    const rawFee =
      body.consultationFee === undefined ? existing.consultationFee : body.consultationFee
    const rawDepartmentId =
      body.departmentId === undefined ? existing.departmentId : body.departmentId
    const rawAvailable =
      body.available === undefined ? existing.available : body.available
    const rawProfileImage =
      body.profileImage === undefined ? existing.profileImage ?? '' : body.profileImage

    const validation = validateDoctorInput({
      name: rawName,
      email: rawEmail,
      specialty: rawSpecialty,
      experience: rawExperience,
      consultationFee: rawFee,
      departmentId: rawDepartmentId,
      available: rawAvailable,
      profileImage: rawProfileImage,
    })
    if (!validation.ok) {
      throw new AppError(
        400,
        validation.error,
        'VALIDATION_ERROR',
        validation.fieldErrors
      )
    }

    const merged = {
      name: normalizePersonName(rawName),
      email: normalizeEmail(rawEmail),
      specialty: normalizePersonName(rawSpecialty),
      experience: parseStrictInteger(rawExperience, {
        min: MIN_EXPERIENCE_YEARS,
        max: MAX_EXPERIENCE_YEARS,
      }),
      consultationFee: parseStrictInteger(rawFee, {
        min: MIN_CONSULTATION_FEE,
        max: MAX_CONSULTATION_FEE,
      }),
      departmentId: rawDepartmentId,
      available: rawAvailable,
      profileImage: typeof rawProfileImage === 'string' ? rawProfileImage.trim() : '',
    }

    const department = await Department.findOne({ id: merged.departmentId }).lean()
    if (!department) {
      throw new AppError(400, 'Selected department does not exist.', 'INVALID_DEPARTMENT', {
        departmentId: 'Selected department does not exist.',
      })
    }

    const duplicateDoctor = await Doctor.findOne({
      id: { $ne: doctorId },
      email: merged.email,
    }).lean()
    if (duplicateDoctor) {
      throw new AppError(
        409,
        `Another doctor already uses email "${merged.email}".`,
        'DUPLICATE_DOCTOR_EMAIL'
      )
    }

    const users = await User.find({}, { _id: 0, passwordHash: 0 }).lean()
    const prevEmailLower = existing.email.trim().toLowerCase()
    const linkedUser =
      users.find(
        (u) => String(u.role).toUpperCase() === 'DOCTOR' && u.doctorId === doctorId
      ) ??
      users.find(
        (u) =>
          String(u.role).toUpperCase() === 'DOCTOR' &&
          !u.doctorId &&
          u.email.trim().toLowerCase() === prevEmailLower
      ) ??
      null

    const userEmailConflict = users.some(
      (u) => u.id !== linkedUser?.id && u.email.trim().toLowerCase() === merged.email
    )
    if (userEmailConflict) {
      throw new AppError(
        409,
        `Another user account already uses email "${merged.email}".`,
        'DUPLICATE_USER_EMAIL'
      )
    }

    const linkedUserNeedsSync = Boolean(
      linkedUser &&
        (linkedUser.email.trim().toLowerCase() !== merged.email ||
          linkedUser.doctorId !== doctorId)
    )

    const { doctor: updatedDoctor } = await runAtomicOperation({
      label: `updateDoctor(${doctorId})`,
      execute: async (session, state) => {
        if (linkedUser && linkedUserNeedsSync) {
          const prevSnapshot = {
            id: linkedUser.id,
            email: linkedUser.email,
            doctorId: linkedUser.doctorId ?? null,
          }
          await User.updateOne(
            { id: linkedUser.id },
            { $set: { email: merged.email, doctorId } },
            session ? { session } : {}
          )
          if (!session) {
            state.previousLinkedUser = prevSnapshot
          }
        }

        const updatedDoc = await Doctor.findOneAndUpdate(
          { id: doctorId },
          {
            $set: {
              name: merged.name,
              email: merged.email,
              specialty: merged.specialty,
              experience: merged.experience,
              consultationFee: merged.consultationFee,
              departmentId: merged.departmentId,
              available: merged.available,
              profileImage: merged.profileImage,
            },
          },
          session ? { session, new: true } : { new: true }
        ).lean()

        if (!updatedDoc) {
          throw new AppError(404, 'Doctor record could not be found.', 'NOT_FOUND')
        }

        return { doctor: stripMongoFields(updatedDoc) }
      },
      rollback: async (state) => {
        if (state.previousLinkedUser) {
          await User.updateOne(
            { id: state.previousLinkedUser.id },
            {
              $set: {
                email: state.previousLinkedUser.email,
                doctorId: state.previousLinkedUser.doctorId,
              },
            }
          )
        }
      },
    })

    const todayIso = getTodayIso(new Date())
    const affectedAppointments = !updatedDoctor.available
      ? await Appointment.find(
          {
            doctorId,
            date: { $gte: todayIso },
            status: { $in: ACTIVE_SLOT_STATUSES },
          },
          { _id: 0 }
        ).lean()
      : []

    const warning =
      affectedAppointments.length > 0
        ? `${updatedDoctor.name} is unavailable, while ${affectedAppointments.length} active upcoming appointment(s) remain scheduled and were NOT cancelled.`
        : null

    return sendOk(res, updatedDoctor, 200, { affectedAppointments, warning })
  })
)

router.patch(
  '/:id/availability',
  requireAuth,
  requireRole('ADMIN', 'DOCTOR'),
  asyncHandler(async (req, res) => {
    const doctorId = req.params.id
    await assertDoctorOwnershipIfDoctorRole(req, doctorId)

    if (typeof req.body?.available !== 'boolean') {
      throw new AppError(
        400,
        'Request body must include boolean "available".',
        'VALIDATION_ERROR',
        { available: 'Request body must include boolean "available".' }
      )
    }

    const updated = await Doctor.findOneAndUpdate(
      { id: doctorId },
      { $set: { available: req.body.available } },
      { new: true }
    ).lean()

    if (!updated) {
      throw new AppError(404, 'Doctor record could not be found.', 'NOT_FOUND')
    }

    const todayIso = getTodayIso(new Date())
    const affectedAppointments = !updated.available
      ? await Appointment.find(
          {
            doctorId,
            date: { $gte: todayIso },
            status: { $in: ACTIVE_SLOT_STATUSES },
          },
          { _id: 0 }
        ).lean()
      : []

    const warning =
      affectedAppointments.length > 0
        ? `${updated.name} marked unavailable, but ${affectedAppointments.length} active upcoming appointment(s) remain scheduled and were NOT automatically cancelled.`
        : null

    return sendOk(res, stripMongoFields(updated), 200, {
      affectedAppointments,
      warning,
    })
  })
)

router.put(
  '/:id/schedule',
  requireAuth,
  requireRole('ADMIN', 'DOCTOR'),
  asyncHandler(async (req, res) => {
    const doctorId = req.params.id
    await assertDoctorOwnershipIfDoctorRole(req, doctorId)

    const body = req.body ?? {}
    const { date, availableSlots, startTime, endTime, slotDuration } = body

    const validation = validateScheduleSlotsInput({
      doctorId,
      date,
      availableSlots,
      startTime,
      endTime,
      slotDuration,
    })
    if (!validation.ok) {
      throw new AppError(
        400,
        validation.error,
        'VALIDATION_ERROR',
        validation.fieldErrors
      )
    }

    const doctor = await Doctor.findOne({ id: doctorId }).lean()
    if (!doctor) {
      throw new AppError(404, 'Doctor record could not be found.', 'NOT_FOUND')
    }

    const normalizedSlots = Array.from(new Set(availableSlots)).sort()
    const currentSchedules = [...(doctor.schedules ?? [])]
    const existingSchedule = currentSchedules.find((entry) => entry.date === date)
    const parsedSlotDuration =
      slotDuration !== undefined
        ? parseStrictInteger(slotDuration, {
            min: MIN_SLOT_DURATION,
            max: MAX_SLOT_DURATION,
          })
        : undefined

    const nextSchedule = existingSchedule
      ? {
          ...existingSchedule,
          startTime: startTime ?? existingSchedule.startTime ?? '09:00',
          endTime: endTime ?? existingSchedule.endTime ?? '17:00',
          slotDuration: parsedSlotDuration ?? existingSchedule.slotDuration ?? 30,
          availableSlots: normalizedSlots,
        }
      : {
          id: `sched-${doctorId}-${date}`,
          doctorId,
          date,
          startTime: startTime ?? normalizedSlots[0] ?? '09:00',
          endTime: endTime ?? normalizedSlots[normalizedSlots.length - 1] ?? '17:00',
          slotDuration: parsedSlotDuration ?? 30,
          availableSlots: normalizedSlots,
        }

    const nextSchedules = existingSchedule
      ? currentSchedules.map((entry) =>
          entry.date === date ? nextSchedule : entry
        )
      : [...currentSchedules, nextSchedule].sort((a, b) => a.date.localeCompare(b.date))

    const updatedDoctor = await Doctor.findOneAndUpdate(
      { id: doctorId },
      { $set: { schedules: nextSchedules } },
      { new: true }
    ).lean()

    const dateActiveAppointments = await Appointment.find(
      {
        doctorId,
        date,
        status: { $in: ACTIVE_SLOT_STATUSES },
      },
      { _id: 0 }
    ).lean()

    const slotSet = new Set(normalizedSlots)
    const affectedAppointments = dateActiveAppointments.filter((appt) => {
      if (normalizedSlots.length === 0) return true
      return !appt.isWalkIn && !slotSet.has(appt.time)
    })

    const warning =
      affectedAppointments.length > 0
        ? `Schedule saved for ${date}, but ${affectedAppointments.length} active appointment(s) are affected and were kept intact (not auto-cancelled).`
        : null

    return sendOk(res, nextSchedule, 200, {
      doctor: stripMongoFields(updatedDoctor),
      affectedAppointments,
      warning,
    })
  })
)

router.delete(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const doctorId = req.params.id
    const existing = await Doctor.findOne({ id: doctorId }, { _id: 0 }).lean()
    if (!existing) {
      throw new AppError(404, 'Doctor record could not be found.', 'NOT_FOUND')
    }

    const [activeCount, totalApptCount, tokenCount] = await Promise.all([
      Appointment.countDocuments({
        doctorId,
        status: { $in: ACTIVE_SLOT_STATUSES },
      }),
      Appointment.countDocuments({ doctorId }),
      QueueToken.countDocuments({ doctorId }),
    ])

    if (activeCount > 0) {
      throw new AppError(
        409,
        `Cannot delete ${existing.name} because they have ${activeCount} active appointment(s). Mark them unavailable or resolve those visits first.`,
        'DOCTOR_IN_USE'
      )
    }
    if (totalApptCount > 0 || tokenCount > 0) {
      throw new AppError(
        409,
        `Cannot delete ${existing.name} because ${totalApptCount} appointment(s) and ${tokenCount} queue token(s) reference them. Mark them unavailable instead.`,
        'DOCTOR_IN_USE'
      )
    }

    await Doctor.deleteOne({ id: doctorId })
    return sendOk(res, existing, 200, { warning: null })
  })
)

export default router
