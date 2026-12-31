import express from 'express'
import {
  canModifyAppointment,
  checkBookingConflict,
  getSlotBreakdownForDoctor,
} from '../../src/utils/appointmentRules.js'
import {
  validateBookingInput,
  validateRescheduleInput,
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

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const filter = {}
    const role = String(req.user.role).toUpperCase()

    if (role === 'PATIENT') {
      const ownPatient = await resolveAuthenticatedPatient(req.user)
      if (!ownPatient) {
        return sendOk(res, [])
      }
      if (req.query.patientId && String(req.query.patientId).trim() !== ownPatient.id) {
        throw new AppError(
          403,
          'You can only view your own appointments.',
          'FORBIDDEN'
        )
      }
      filter.patientId = ownPatient.id
    } else if (role === 'DOCTOR') {
      const ownDoctor = await resolveAuthenticatedDoctor(req.user)
      if (!ownDoctor) {
        return sendOk(res, [])
      }
      if (req.query.doctorId && String(req.query.doctorId).trim() !== ownDoctor.id) {
        throw new AppError(
          403,
          'You can only view appointments assigned to you.',
          'FORBIDDEN'
        )
      }
      filter.doctorId = ownDoctor.id
    } else {
      if (req.query.patientId) filter.patientId = String(req.query.patientId).trim()
      if (req.query.doctorId) filter.doctorId = String(req.query.doctorId).trim()
    }

    if (req.query.departmentId) filter.departmentId = String(req.query.departmentId).trim()
    if (req.query.date) filter.date = String(req.query.date).trim()
    if (req.query.status) filter.status = String(req.query.status).trim().toUpperCase()

    const appointments = await Appointment.find(filter, { _id: 0 })
      .sort({ date: -1, time: 1, id: 1 })
      .lean()
    return sendOk(res, appointments)
  })
)

router.post(
  '/',
  requireAuth,
  requireRole('PATIENT', 'RECEPTIONIST', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const body = req.body ?? {}
    let effectivePatientId = body.patientId

    if (req.user.role === 'PATIENT') {
      const ownPatient = await resolveAuthenticatedPatient(req.user)
      if (!ownPatient) {
        throw new AppError(
          404,
          'No patient profile is associated with your account.',
          'NOT_FOUND'
        )
      }
      if (body.patientId && body.patientId !== ownPatient.id) {
        throw new AppError(
          403,
          'Patients can only book appointments for themselves.',
          'FORBIDDEN'
        )
      }
      effectivePatientId = ownPatient.id
    }

    const { doctorId, date, time } = body
    const inputValidation = validateBookingInput({
      patientId: effectivePatientId,
      doctorId,
      date,
      time,
    })
    if (!inputValidation.ok) {
      throw new AppError(
        400,
        inputValidation.error,
        'VALIDATION_ERROR',
        inputValidation.fieldErrors
      )
    }

    const [patient, doctor] = await Promise.all([
      Patient.findOne({ id: effectivePatientId }, { _id: 0 }).lean(),
      Doctor.findOne({ id: doctorId }, { _id: 0 }).lean(),
    ])

    if (!patient) {
      throw new AppError(404, 'Selected patient profile could not be found.', 'NOT_FOUND')
    }
    if (!doctor) {
      throw new AppError(404, 'Selected doctor could not be found.', 'NOT_FOUND')
    }
    if (!doctor.available) {
      throw new AppError(
        409,
        `${doctor.name} is currently unavailable for booking.`,
        'DOCTOR_UNAVAILABLE'
      )
    }

    const now = new Date()
    const dateAppointments = await Appointment.find({ date }, { _id: 0 }).lean()
    const breakdown = getSlotBreakdownForDoctor({
      doctor,
      date,
      schedules: doctor.schedules ?? [],
      appointments: dateAppointments,
      now,
    })

    const matchedSlot = breakdown.slots.find((slot) => slot.time === time)
    if (!matchedSlot || !matchedSlot.isAvailable) {
      if (matchedSlot?.status === 'past') {
        throw new AppError(400, 'That time slot has already passed today.', 'PAST_SLOT')
      }
      if (matchedSlot?.status === 'booked') {
        throw new AppError(
          409,
          'This doctor already has an active appointment at that date and time.',
          'BOOKING_CONFLICT'
        )
      }
      if (breakdown.isClosedBySchedule) {
        throw new AppError(
          409,
          breakdown.reason ?? 'Doctor has no open clinic slots on this date.',
          'DOCTOR_CLOSED'
        )
      }
      throw new AppError(
        400,
        breakdown.reason ?? 'Selected time slot is not available on this date.',
        'SLOT_UNAVAILABLE'
      )
    }

    const conflictCheck = checkBookingConflict({
      patientId: effectivePatientId,
      doctorId,
      date,
      time,
      appointments: dateAppointments,
    })
    if (!conflictCheck.ok) {
      throw new AppError(409, conflictCheck.error, 'BOOKING_CONFLICT')
    }

    const nowIso = now.toISOString()
    const created = await Appointment.create({
      id: createEntityId('apt'),
      patientId: effectivePatientId,
      doctorId,
      departmentId: doctor.departmentId,
      date,
      time,
      isWalkIn: false,
      status: 'BOOKED',
      tokenId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    })

    const notif = await appendRegisteredNotification({
      patient,
      title: 'Appointment Booked',
      message: `Booked with ${doctor.name} on ${date} at ${time}.`,
      type: 'success',
      nowIso,
    })

    return sendOk(res, stripMongoFields(created), 201, {
      ...(notif.warning ? { warning: notif.warning } : {}),
    })
  })
)

router.patch(
  '/:id/cancel',
  requireAuth,
  requireRole('PATIENT', 'RECEPTIONIST', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const appointmentId = req.params.id
    const existing = await Appointment.findOne({ id: appointmentId }, { _id: 0 }).lean()
    if (!existing) {
      throw new AppError(404, 'Appointment could not be found.', 'NOT_FOUND')
    }

    if (req.user.role === 'PATIENT') {
      const ownPatient = await resolveAuthenticatedPatient(req.user)
      if (!ownPatient || existing.patientId !== ownPatient.id) {
        throw new AppError(
          403,
          'You can only cancel your own appointments.',
          'FORBIDDEN'
        )
      }
    }

    if (!canModifyAppointment(existing)) {
      throw new AppError(
        409,
        `Appointments in "${existing.status}" status cannot be cancelled.`,
        'INVALID_STATUS_TRANSITION'
      )
    }

    const nowIso = new Date().toISOString()
    const linkedToken = existing.tokenId
      ? await QueueToken.findOne({ id: existing.tokenId }, { _id: 0 }).lean()
      : null

    const { appointment: updatedAppointment, token: updatedToken } =
      await runAtomicOperation({
        label: `cancelAppointment(${appointmentId})`,
        execute: async (session, state) => {
          let nextToken = linkedToken
          if (linkedToken && linkedToken.status !== 'CANCELLED') {
            const updatedTok = await QueueToken.findOneAndUpdate(
              { id: linkedToken.id },
              { $set: { status: 'CANCELLED' } },
              session ? { session, new: true } : { new: true }
            ).lean()
            if (!session) {
              state.previousToken = { id: linkedToken.id, status: linkedToken.status }
            }
            nextToken = stripMongoFields(updatedTok)
          }

          const updatedAppt = await Appointment.findOneAndUpdate(
            { id: appointmentId },
            { $set: { status: 'CANCELLED', updatedAt: nowIso } },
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
      Patient.findOne({ id: existing.patientId }, { _id: 0 }).lean(),
      Doctor.findOne({ id: existing.doctorId }, { _id: 0 }).lean(),
    ])

    const notif = await appendRegisteredNotification({
      patient,
      title: 'Appointment Cancelled',
      message: `Cancelled visit with ${doctor?.name ?? 'your doctor'} on ${existing.date} at ${existing.time}.`,
      type: 'warning',
      nowIso,
    })

    return sendOk(res, updatedAppointment, 200, {
      ...(updatedToken ? { token: updatedToken } : {}),
      ...(notif.warning ? { warning: notif.warning } : {}),
    })
  })
)

router.patch(
  '/:id/reschedule',
  requireAuth,
  requireRole('PATIENT', 'RECEPTIONIST', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const appointmentId = req.params.id
    const { date, time } = req.body ?? {}

    const inputValidation = validateRescheduleInput({ appointmentId, date, time })
    if (!inputValidation.ok) {
      throw new AppError(
        400,
        inputValidation.error,
        'VALIDATION_ERROR',
        inputValidation.fieldErrors
      )
    }

    const existing = await Appointment.findOne({ id: appointmentId }, { _id: 0 }).lean()
    if (!existing) {
      throw new AppError(404, 'Appointment could not be found.', 'NOT_FOUND')
    }

    if (req.user.role === 'PATIENT') {
      const ownPatient = await resolveAuthenticatedPatient(req.user)
      if (!ownPatient || existing.patientId !== ownPatient.id) {
        throw new AppError(
          403,
          'You can only reschedule your own appointments.',
          'FORBIDDEN'
        )
      }
    }

    if (!canModifyAppointment(existing)) {
      throw new AppError(
        409,
        `Appointments in "${existing.status}" status cannot be rescheduled.`,
        'INVALID_STATUS_TRANSITION'
      )
    }

    const doctor = await Doctor.findOne({ id: existing.doctorId }, { _id: 0 }).lean()
    if (!doctor || !doctor.available) {
      throw new AppError(
        409,
        `${doctor?.name ?? 'This doctor'} is currently unavailable for rescheduling.`,
        'DOCTOR_UNAVAILABLE'
      )
    }

    const now = new Date()
    const dateAppointments = await Appointment.find({ date }, { _id: 0 }).lean()
    const breakdown = getSlotBreakdownForDoctor({
      doctor,
      date,
      schedules: doctor.schedules ?? [],
      appointments: dateAppointments,
      excludeAppointmentId: appointmentId,
      now,
    })

    const matchedSlot = breakdown.slots.find((slot) => slot.time === time)
    if (!matchedSlot || !matchedSlot.isAvailable) {
      if (matchedSlot?.status === 'past') {
        throw new AppError(400, 'That time slot has already passed today.', 'PAST_SLOT')
      }
      if (matchedSlot?.status === 'booked') {
        throw new AppError(
          409,
          'This doctor already has another appointment at that date and time.',
          'BOOKING_CONFLICT'
        )
      }
      if (breakdown.isClosedBySchedule) {
        throw new AppError(
          409,
          breakdown.reason ?? 'Doctor has no open clinic slots on this date.',
          'DOCTOR_CLOSED'
        )
      }
      throw new AppError(
        400,
        breakdown.reason ?? 'Selected time slot is not available on this date.',
        'SLOT_UNAVAILABLE'
      )
    }

    const conflictCheck = checkBookingConflict({
      patientId: existing.patientId,
      doctorId: existing.doctorId,
      date,
      time,
      appointments: dateAppointments,
      excludeAppointmentId: appointmentId,
    })
    if (!conflictCheck.ok) {
      throw new AppError(409, conflictCheck.error, 'BOOKING_CONFLICT')
    }

    const nowIso = now.toISOString()
    const linkedToken = existing.tokenId
      ? await QueueToken.findOne({ id: existing.tokenId }, { _id: 0 }).lean()
      : null

    const { appointment: updatedAppointment, token: updatedToken } =
      await runAtomicOperation({
        label: `rescheduleAppointment(${appointmentId})`,
        execute: async (session, state) => {
          let nextToken = linkedToken
          if (linkedToken && linkedToken.status !== 'CANCELLED') {
            const updatedTok = await QueueToken.findOneAndUpdate(
              { id: linkedToken.id },
              { $set: { status: 'CANCELLED' } },
              session ? { session, new: true } : { new: true }
            ).lean()
            if (!session) {
              state.previousToken = { id: linkedToken.id, status: linkedToken.status }
            }
            nextToken = stripMongoFields(updatedTok)
          }

          const updatedAppt = await Appointment.findOneAndUpdate(
            { id: appointmentId },
            {
              $set: {
                date,
                time,
                status: 'BOOKED',
                tokenId: null,
                updatedAt: nowIso,
              },
            },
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

    const patient = await Patient.findOne({ id: existing.patientId }, { _id: 0 }).lean()
    const notif = await appendRegisteredNotification({
      patient,
      title: 'Appointment Rescheduled',
      message: `Rescheduled ${doctor.name} to ${date} at ${time}.`,
      type: 'info',
      nowIso,
    })

    return sendOk(res, updatedAppointment, 200, {
      ...(updatedToken ? { token: updatedToken } : {}),
      ...(notif.warning ? { warning: notif.warning } : {}),
    })
  })
)

export default router
