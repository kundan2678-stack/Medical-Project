import express from 'express'
import { format } from 'date-fns'
import { getTodayIso } from '../../src/utils/dateHelpers.js'
import {
  generateNextTokenNumber,
  getNextWaitingToken,
  parseTokenSequence,
  validateQueueTransition,
} from '../../src/utils/queueRules.js'
import {
  isValidDateIso,
  normalizePersonName,
  parseValidPatientAge,
  validateWalkInInput,
} from '../../src/utils/validation.js'
import { runAtomicOperation } from '../config/db.js'
import {
  requireAuth,
  requireRole,
  resolveAuthenticatedDoctor,
  resolveAuthenticatedPatient,
} from '../middleware/auth.js'
import { Appointment, Doctor, Patient, QueueToken } from '../models/index.js'
import { AppError, asyncHandler, sendOk, stripMongoFields } from '../utils/httpErrors.js'
import { createEntityId } from '../utils/idGenerator.js'
import { appendRegisteredNotification } from '../utils/notifications.js'

const router = express.Router()
const VALID_QUEUE_STATUSES = new Set([
  'WAITING',
  'CALLED',
  'IN_CONSULTATION',
  'COMPLETED',
  'CANCELLED',
])

function sortQueueTokensList(tokens = []) {
  return [...tokens].sort((a, b) => {
    const dateDiff = String(b.queueDate ?? '').localeCompare(String(a.queueDate ?? ''))
    if (dateDiff !== 0) return dateDiff
    const seqDiff = parseTokenSequence(a.tokenNumber) - parseTokenSequence(b.tokenNumber)
    if (seqDiff !== 0) return seqDiff
    return String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? ''))
  })
}

async function assertDoctorQueueOwnership(req, targetDoctorId) {
  if (req.user?.role !== 'DOCTOR') return
  const ownDoctor = await resolveAuthenticatedDoctor(req.user)
  if (!ownDoctor || ownDoctor.id !== targetDoctorId) {
    throw new AppError(
      403,
      'You can only manage patients in your own clinic queue.',
      'FORBIDDEN'
    )
  }
}

async function transitionTokenAndAppointment({ token, nextStatus, now = new Date() }) {
  const existingAppointment = await Appointment.findOne(
    { id: token.appointmentId },
    { _id: 0 }
  ).lean()
  if (!existingAppointment) {
    throw new AppError(404, 'Linked appointment record could not be found.', 'NOT_FOUND')
  }

  const sameDoctorDateTokens = await QueueToken.find(
    { doctorId: token.doctorId, queueDate: token.queueDate },
    { _id: 0 }
  ).lean()

  const transitionCheck = validateQueueTransition({
    currentStatus: existingAppointment.status,
    nextStatus,
    doctorId: existingAppointment.doctorId,
    queueDate: token.queueDate,
    queueTokens: sameDoctorDateTokens,
    excludeTokenId: token.id,
  })
  if (!transitionCheck.ok) {
    throw new AppError(409, transitionCheck.error, 'INVALID_QUEUE_TRANSITION')
  }

  const nowIso = now.toISOString()
  const { appointment: updatedAppointment, token: updatedToken } =
    await runAtomicOperation({
      label: `queueTransition(${token.id} -> ${nextStatus})`,
      execute: async (session, state) => {
        let nextToken = token
        if (token.status !== nextStatus) {
          const updatedTok = await QueueToken.findOneAndUpdate(
            { id: token.id },
            { $set: { status: nextStatus } },
            session ? { session, new: true } : { new: true }
          ).lean()
          if (!session) {
            state.previousToken = { id: token.id, status: token.status }
          }
          nextToken = stripMongoFields(updatedTok)
        }

        const updatedAppt = await Appointment.findOneAndUpdate(
          { id: existingAppointment.id },
          { $set: { status: nextStatus, updatedAt: nowIso } },
          session ? { session, new: true } : { new: true }
        ).lean()

        return {
          appointment: stripMongoFields(updatedAppt),
          token: nextToken,
        }
      },
      rollback: async (state) => {
        if (state.previousToken) {
          await QueueToken.updateOne(
            { id: state.previousToken.id },
            { $set: { status: state.previousToken.status } }
          )
        }
      },
    })

  const [patient, doctor] = await Promise.all([
    Patient.findOne({ id: existingAppointment.patientId }, { _id: 0 }).lean(),
    Doctor.findOne({ id: existingAppointment.doctorId }, { _id: 0 }).lean(),
  ])

  const notifType =
    nextStatus === 'COMPLETED'
      ? 'success'
      : nextStatus === 'CANCELLED'
        ? 'warning'
        : 'info'
  const readableStatus = nextStatus.replace('_', ' ')
  const notif = await appendRegisteredNotification({
    patient,
    title: `Visit ${readableStatus}`,
    message: `Your visit with ${doctor?.name ?? 'your doctor'} (${updatedToken.tokenNumber}) is now ${readableStatus}.`,
    type: notifType,
    nowIso,
  })

  return {
    data: { appointment: updatedAppointment, token: updatedToken },
    warning: notif.warning,
  }
}

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const filter = {}
    const role = String(req.user.role).toUpperCase()

    if (role === 'PATIENT') {
      const ownPatient = await resolveAuthenticatedPatient(req.user)
      if (!ownPatient) return sendOk(res, [])
      filter.patientId = ownPatient.id
    } else if (role === 'DOCTOR') {
      const ownDoctor = await resolveAuthenticatedDoctor(req.user)
      if (!ownDoctor) return sendOk(res, [])
      if (req.query.doctorId && String(req.query.doctorId).trim() !== ownDoctor.id) {
        throw new AppError(403, 'You can only view your own queue tokens.', 'FORBIDDEN')
      }
      filter.doctorId = ownDoctor.id
    } else if (req.query.doctorId) {
      filter.doctorId = String(req.query.doctorId).trim()
    }

    const rawDate = req.query.date ?? req.query.queueDate
    if (rawDate) {
      filter.queueDate = String(rawDate).trim()
    }
    if (req.query.status) {
      filter.status = String(req.query.status).trim().toUpperCase()
    }

    const tokens = await QueueToken.find(filter, { _id: 0 }).lean()
    return sendOk(res, sortQueueTokensList(tokens))
  })
)

router.post(
  '/check-in',
  requireAuth,
  requireRole('RECEPTIONIST', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const appointmentId = req.body?.appointmentId
    if (!appointmentId || typeof appointmentId !== 'string') {
      throw new AppError(400, 'Appointment reference is missing.', 'VALIDATION_ERROR', {
        appointmentId: 'Appointment reference is missing.',
      })
    }

    const now = new Date()
    const todayIso = getTodayIso(now)
    const existing = await Appointment.findOne({ id: appointmentId }, { _id: 0 }).lean()
    if (!existing) {
      throw new AppError(404, 'Appointment could not be found.', 'NOT_FOUND')
    }
    if (existing.date !== todayIso) {
      throw new AppError(
        400,
        `Check-in is only allowed for today's visits (this visit is scheduled for ${existing.date}).`,
        'CHECKIN_DATE_MISMATCH'
      )
    }
    if (existing.status !== 'BOOKED') {
      throw new AppError(
        409,
        `Only BOOKED appointments can check in (current status: ${existing.status}).`,
        'INVALID_STATUS_TRANSITION'
      )
    }

    const tokenLookupFilter = existing.tokenId
      ? { $or: [{ id: existing.tokenId }, { appointmentId: existing.id }] }
      : { appointmentId: existing.id }

    const [activeExistingToken, sameDoctorDateTokens, doctors] = await Promise.all([
      QueueToken.findOne(
        {
          ...tokenLookupFilter,
          status: { $ne: 'CANCELLED' },
        },
        { _id: 0 }
      ).lean(),
      QueueToken.find(
        { doctorId: existing.doctorId, queueDate: todayIso },
        { _id: 0 }
      ).lean(),
      Doctor.find({}, { _id: 0, id: 1 }).sort({ createdAt: 1, id: 1 }).lean(),
    ])

    if (activeExistingToken) {
      throw new AppError(
        409,
        `Appointment already has active token ${activeExistingToken.tokenNumber}.`,
        'ALREADY_CHECKED_IN'
      )
    }

    const tokenNumber = generateNextTokenNumber({
      doctorId: existing.doctorId,
      queueDate: todayIso,
      queueTokens: sameDoctorDateTokens,
      doctors,
    })

    const nowIso = now.toISOString()
    const newTokenPayload = {
      id: createEntityId('tok'),
      appointmentId: existing.id,
      doctorId: existing.doctorId,
      patientId: existing.patientId,
      tokenNumber,
      queueDate: todayIso,
      status: 'WAITING',
      createdAt: nowIso,
    }

    const { appointment: updatedAppointment, token: createdToken } =
      await runAtomicOperation({
        label: `checkIn(${appointmentId})`,
        execute: async (session, state) => {
          const [createdTokDoc] = await QueueToken.create(
            [newTokenPayload],
            session ? { session } : {}
          )
          if (!session) {
            state.createdTokenId = newTokenPayload.id
          }

          const updatedAppt = await Appointment.findOneAndUpdate(
            { id: existing.id },
            {
              $set: {
                status: 'WAITING',
                tokenId: newTokenPayload.id,
                updatedAt: nowIso,
              },
            },
            session ? { session, new: true } : { new: true }
          ).lean()

          return {
            token: stripMongoFields(createdTokDoc),
            appointment: stripMongoFields(updatedAppt),
          }
        },
        rollback: async (state) => {
          if (state.createdTokenId) {
            await QueueToken.deleteOne({ id: state.createdTokenId })
          }
        },
      })

    const [patient, doctor] = await Promise.all([
      Patient.findOne({ id: existing.patientId }, { _id: 0 }).lean(),
      Doctor.findOne({ id: existing.doctorId }, { _id: 0 }).lean(),
    ])
    const notif = await appendRegisteredNotification({
      patient,
      title: 'Checked In — Token Assigned',
      message: `Checked in for ${doctor?.name ?? 'your doctor'}. Token ${createdToken.tokenNumber} is Waiting.`,
      type: 'info',
      nowIso,
    })

    return sendOk(res, { appointment: updatedAppointment, token: createdToken }, 201, {
      ...(notif.warning ? { warning: notif.warning } : {}),
    })
  })
)

router.post(
  '/walk-in',
  requireAuth,
  requireRole('RECEPTIONIST', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const { name, age, phone, gender, doctorId } = req.body ?? {}
    const inputCheck = validateWalkInInput({ name, age, phone, gender, doctorId })
    if (!inputCheck.ok) {
      throw new AppError(
        400,
        inputCheck.error,
        'VALIDATION_ERROR',
        inputCheck.fieldErrors
      )
    }

    const doctor = await Doctor.findOne({ id: doctorId }, { _id: 0 }).lean()
    if (!doctor) {
      throw new AppError(404, 'Selected doctor could not be found.', 'NOT_FOUND')
    }
    if (!doctor.available) {
      throw new AppError(
        409,
        `${doctor.name} is currently marked unavailable.`,
        'DOCTOR_UNAVAILABLE'
      )
    }

    const now = new Date()
    const todayIso = getTodayIso(now)
    const todaySchedule = (doctor.schedules ?? []).find(
      (entry) => entry.date === todayIso
    )
    if (
      todaySchedule &&
      Array.isArray(todaySchedule.availableSlots) &&
      todaySchedule.availableSlots.length === 0
    ) {
      throw new AppError(
        409,
        `${doctor.name} is closed today (no walk-ins accepted on closed dates).`,
        'DOCTOR_CLOSED'
      )
    }

    const [sameDoctorDateTokens, doctors] = await Promise.all([
      QueueToken.find({ doctorId: doctor.id, queueDate: todayIso }, { _id: 0 }).lean(),
      Doctor.find({}, { _id: 0, id: 1 }).sort({ createdAt: 1, id: 1 }).lean(),
    ])

    const nowIso = now.toISOString()
    const patientId = createEntityId('pat')
    const appointmentId = createEntityId('apt')
    const tokenId = createEntityId('tok')
    const tokenNumber = generateNextTokenNumber({
      doctorId: doctor.id,
      queueDate: todayIso,
      queueTokens: sameDoctorDateTokens,
      doctors,
    })

    const result = await runAtomicOperation({
      label: `walkIn(${doctor.id})`,
      execute: async (session, state) => {
        const opts = session ? { session } : {}
        const [createdPatient] = await Patient.create(
          [
            {
              id: patientId,
              userId: '',
              name: normalizePersonName(name),
              age: parseValidPatientAge(age),
              phone: phone.trim(),
              gender,
              isWalkIn: true,
              createdAt: nowIso,
            },
          ],
          opts
        )
        if (!session) state.createdPatientId = patientId

        const [createdToken] = await QueueToken.create(
          [
            {
              id: tokenId,
              appointmentId,
              doctorId: doctor.id,
              patientId,
              tokenNumber,
              queueDate: todayIso,
              status: 'WAITING',
              createdAt: nowIso,
            },
          ],
          opts
        )
        if (!session) state.createdTokenId = tokenId

        const [createdAppointment] = await Appointment.create(
          [
            {
              id: appointmentId,
              patientId,
              doctorId: doctor.id,
              departmentId: doctor.departmentId,
              date: todayIso,
              time: format(now, 'HH:mm'),
              isWalkIn: true,
              status: 'WAITING',
              tokenId,
              createdAt: nowIso,
              updatedAt: nowIso,
            },
          ],
          opts
        )

        return {
          patient: stripMongoFields(createdPatient),
          appointment: stripMongoFields(createdAppointment),
          token: stripMongoFields(createdToken),
        }
      },
      rollback: async (state) => {
        if (state.createdTokenId) {
          await QueueToken.deleteOne({ id: state.createdTokenId })
        }
        if (state.createdPatientId) {
          await Patient.deleteOne({ id: state.createdPatientId })
        }
      },
    })

    return sendOk(res, result, 201, { warning: null })
  })
)

router.post(
  '/call-next',
  requireAuth,
  requireRole('DOCTOR', 'RECEPTIONIST', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const now = new Date()
    const doctorId = req.body?.doctorId
    const queueDate = req.body?.queueDate || getTodayIso(now)

    if (!doctorId || typeof doctorId !== 'string') {
      throw new AppError(400, 'Doctor reference is required.', 'VALIDATION_ERROR', {
        doctorId: 'Doctor reference is required.',
      })
    }
    if (!isValidDateIso(queueDate)) {
      throw new AppError(400, 'Please provide a valid YYYY-MM-DD queueDate.', 'VALIDATION_ERROR', {
        queueDate: 'Please provide a valid YYYY-MM-DD queueDate.',
      })
    }

    await assertDoctorQueueOwnership(req, doctorId)

    const doctor = await Doctor.findOne({ id: doctorId }, { _id: 0 }).lean()
    if (!doctor) {
      throw new AppError(404, 'Selected doctor could not be found.', 'NOT_FOUND')
    }

    const doctorDateTokens = await QueueToken.find(
      { doctorId, queueDate },
      { _id: 0 }
    ).lean()
    const nextToken = getNextWaitingToken({
      doctorId,
      queueDate,
      queueTokens: doctorDateTokens,
    })

    if (!nextToken) {
      throw new AppError(
        404,
        'No waiting patients are currently queued for this doctor on this date.',
        'NO_WAITING_PATIENTS'
      )
    }

    const transitioned = await transitionTokenAndAppointment({
      token: nextToken,
      nextStatus: 'CALLED',
      now,
    })

    return sendOk(res, transitioned.data, 200, {
      ...(transitioned.warning ? { warning: transitioned.warning } : {}),
    })
  })
)

router.patch(
  '/tokens/:id/status',
  requireAuth,
  requireRole('DOCTOR', 'RECEPTIONIST', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const tokenId = req.params.id
    const nextStatus =
      typeof req.body?.status === 'string'
        ? req.body.status.trim().toUpperCase()
        : ''

    if (!VALID_QUEUE_STATUSES.has(nextStatus)) {
      throw new AppError(
        400,
        'Status must be one of WAITING, CALLED, IN_CONSULTATION, COMPLETED, or CANCELLED.',
        'VALIDATION_ERROR',
        {
          status:
            'Status must be one of WAITING, CALLED, IN_CONSULTATION, COMPLETED, or CANCELLED.',
        }
      )
    }

    const token = await QueueToken.findOne({ id: tokenId }, { _id: 0 }).lean()
    if (!token) {
      throw new AppError(404, 'Queue token could not be found.', 'NOT_FOUND')
    }

    await assertDoctorQueueOwnership(req, token.doctorId)

    const transitioned = await transitionTokenAndAppointment({
      token,
      nextStatus,
      now: new Date(),
    })

    return sendOk(res, transitioned.data, 200, {
      ...(transitioned.warning ? { warning: transitioned.warning } : {}),
    })
  })
)

export default router
