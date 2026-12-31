import { getDoctorById } from './doctorService.js'
import { getPatientById } from './patientService.js'
import {
  readEntityCollection,
  saveEntityCollection,
  STORAGE_KEYS,
} from './storageService.js'
import {
  canModifyAppointment,
  checkBookingConflict,
  getSlotBreakdownForDoctor,
} from '../utils/appointmentRules.js'
import { validateBookingInput, validateRescheduleInput } from '../utils/validation.js'

function createId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

function appendPatientNotification({
  patient,
  title,
  message,
  type,
  nowIso,
  customStorage,
}) {
  const existing = readEntityCollection(STORAGE_KEYS.NOTIFICATIONS, [], customStorage)
  if (!patient?.userId) {
    return { notifications: existing, warning: null }
  }

  const nextNotification = {
    id: createId('notif'),
    userId: patient.userId,
    title,
    message,
    type,
    isRead: false,
    createdAt: nowIso,
  }
  const nextNotifications = [nextNotification, ...existing]
  const writeResult = saveEntityCollection(
    STORAGE_KEYS.NOTIFICATIONS,
    nextNotifications,
    customStorage
  )

  if (!writeResult.ok) {
    return {
      notifications: existing,
      warning: `Appointment saved, but notification could not be saved: ${writeResult.error}`,
    }
  }

  return { notifications: nextNotifications, warning: null }
}

/**
 * Shared atomic-style persistence helper for appointment updates that must also
 * mark a linked QueueToken as CANCELLED:
 * 1. Capture only the linked QueueToken record before writing.
 * 2. Persist linked token cancellation first (idempotent if already CANCELLED on retry).
 * 3. Persist updated appointments; if that fails, re-read queue_tokens and restore
 *    only the linked token record, returning an explicit partial-state error if
 *    rollback also fails.
 */
function persistAppointmentWithLinkedTokenCancel({
  existing,
  nextAppointments,
  customStorage,
}) {
  const initialTokens = readEntityCollection(
    STORAGE_KEYS.QUEUE_TOKENS,
    [],
    customStorage
  )
  let nextQueueTokens = initialTokens
  let previousLinkedToken = null

  if (existing.tokenId) {
    const linkedToken = initialTokens.find((t) => t.id === existing.tokenId)
    if (linkedToken && linkedToken.status !== 'CANCELLED') {
      previousLinkedToken = { ...linkedToken }
      nextQueueTokens = initialTokens.map((token) =>
        token.id === existing.tokenId ? { ...token, status: 'CANCELLED' } : token
      )
      const tokenWrite = saveEntityCollection(
        STORAGE_KEYS.QUEUE_TOKENS,
        nextQueueTokens,
        customStorage
      )
      if (!tokenWrite.ok) {
        return { ok: false, error: tokenWrite.error }
      }
    }
  }

  const apptWrite = saveEntityCollection(
    STORAGE_KEYS.APPOINTMENTS,
    nextAppointments,
    customStorage
  )
  if (!apptWrite.ok) {
    if (previousLinkedToken) {
      const currentTokens = readEntityCollection(
        STORAGE_KEYS.QUEUE_TOKENS,
        [],
        customStorage
      )
      const restoredTokens = currentTokens.map((token) =>
        token.id === previousLinkedToken.id ? previousLinkedToken : token
      )
      const rollbackWrite = saveEntityCollection(
        STORAGE_KEYS.QUEUE_TOKENS,
        restoredTokens,
        customStorage
      )
      if (!rollbackWrite.ok) {
        const partialMessage = `${apptWrite.error} Linked queue token (${previousLinkedToken.tokenNumber}) was already marked CANCELLED and rollback failed (${rollbackWrite.error}); retry to finish updating the appointment.`
        return {
          ok: false,
          error: partialMessage,
          partialWrite: true,
          warning: partialMessage,
          rollbackError: rollbackWrite.error,
          queueTokens: currentTokens,
        }
      }
    }
    return { ok: false, error: apptWrite.error }
  }

  return { ok: true, queueTokens: nextQueueTokens }
}

export function getAppointments(customStorage) {
  return readEntityCollection(STORAGE_KEYS.APPOINTMENTS, [], customStorage)
}

export function getAppointmentById(id, customStorage) {
  if (!id) return null
  return getAppointments(customStorage).find((appt) => appt.id === id) ?? null
}

export function getPatientAppointments(patientId, customStorage) {
  if (!patientId) return []
  return getAppointments(customStorage).filter((appt) => appt.patientId === patientId)
}

export function getDoctorAppointments(doctorId, date, customStorage) {
  if (!doctorId) return []
  return getAppointments(customStorage).filter(
    (appt) => appt.doctorId === doctorId && (!date || appt.date === date)
  )
}

/**
 * Books a new appointment after validating rules, slot availability, and duplicate prevention.
 */
export function createAppointment(
  { patientId, doctorId, date, time },
  customStorage,
  now = new Date()
) {
  const inputValidation = validateBookingInput({ patientId, doctorId, date, time })
  if (!inputValidation.ok) {
    return { ok: false, error: inputValidation.error }
  }

  const patient = getPatientById(patientId, customStorage)
  if (!patient) {
    return { ok: false, error: 'Selected patient profile could not be found.' }
  }

  const doctor = getDoctorById(doctorId, customStorage)
  if (!doctor) {
    return { ok: false, error: 'Selected doctor could not be found.' }
  }
  if (!doctor.available) {
    return { ok: false, error: `${doctor.name} is currently unavailable for booking.` }
  }

  const schedules = readEntityCollection(STORAGE_KEYS.SCHEDULES, [], customStorage)
  const appointments = getAppointments(customStorage)
  const queueTokens = readEntityCollection(STORAGE_KEYS.QUEUE_TOKENS, [], customStorage)

  const breakdown = getSlotBreakdownForDoctor({
    doctor,
    date,
    schedules,
    appointments,
    now,
  })
  const matchedSlot = breakdown.slots.find((slot) => slot.time === time)
  if (!matchedSlot || !matchedSlot.isAvailable) {
    if (matchedSlot?.status === 'past') {
      return { ok: false, error: 'That time slot has already passed today.' }
    }
    if (matchedSlot?.status === 'booked') {
      return {
        ok: false,
        error: 'This doctor already has an active appointment at that date and time.',
      }
    }
    return {
      ok: false,
      error: breakdown.reason ?? 'Selected time slot is not available on this date.',
    }
  }

  const conflictCheck = checkBookingConflict({
    patientId,
    doctorId,
    date,
    time,
    appointments,
  })
  if (!conflictCheck.ok) {
    return { ok: false, error: conflictCheck.error }
  }

  const nowIso = now.toISOString()
  const newAppointment = {
    id: createId('apt'),
    patientId,
    doctorId,
    departmentId: doctor.departmentId,
    date,
    time,
    status: 'BOOKED',
    tokenId: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  }

  const nextAppointments = [newAppointment, ...appointments]
  const writeResult = saveEntityCollection(
    STORAGE_KEYS.APPOINTMENTS,
    nextAppointments,
    customStorage
  )
  if (!writeResult.ok) {
    return { ok: false, error: writeResult.error }
  }

  const notifResult = appendPatientNotification({
    patient,
    title: 'Appointment Booked',
    message: `Booked with ${doctor.name} on ${date} at ${time}.`,
    type: 'success',
    nowIso,
    customStorage,
  })

  return {
    ok: true,
    data: newAppointment,
    appointments: nextAppointments,
    queueTokens,
    notifications: notifResult.notifications,
    warning: notifResult.warning,
    error: null,
  }
}

/**
 * Cancels a modifiable appointment and marks any linked QueueToken as CANCELLED.
 */
export function cancelAppointment(appointmentId, customStorage, now = new Date()) {
  if (!appointmentId) {
    return { ok: false, error: 'Appointment reference is missing.' }
  }

  const appointments = getAppointments(customStorage)
  const existing = appointments.find((appt) => appt.id === appointmentId)
  if (!existing) {
    return { ok: false, error: 'Appointment could not be found.' }
  }

  if (!canModifyAppointment(existing)) {
    return {
      ok: false,
      error: `Appointments in "${existing.status}" status cannot be cancelled.`,
    }
  }

  const nowIso = now.toISOString()
  const updatedAppointment = {
    ...existing,
    status: 'CANCELLED',
    updatedAt: nowIso,
  }
  const nextAppointments = appointments.map((appt) =>
    appt.id === appointmentId ? updatedAppointment : appt
  )

  const persistResult = persistAppointmentWithLinkedTokenCancel({
    existing,
    nextAppointments,
    customStorage,
  })
  if (!persistResult.ok) {
    return persistResult
  }

  const patient = getPatientById(existing.patientId, customStorage)
  const doctor = getDoctorById(existing.doctorId, customStorage)
  const notifResult = appendPatientNotification({
    patient,
    title: 'Appointment Cancelled',
    message: `Cancelled visit with ${doctor?.name ?? 'your doctor'} on ${existing.date} at ${existing.time}.`,
    type: 'warning',
    nowIso,
    customStorage,
  })

  return {
    ok: true,
    data: updatedAppointment,
    appointments: nextAppointments,
    queueTokens: persistResult.queueTokens,
    notifications: notifResult.notifications,
    warning: notifResult.warning,
    error: null,
  }
}

/**
 * Reschedules a modifiable appointment to a new date & open time slot,
 * excluding its own ID from conflict checks and cancelling any old linked QueueToken.
 */
export function rescheduleAppointment(
  appointmentId,
  { date, time },
  customStorage,
  now = new Date()
) {
  const inputValidation = validateRescheduleInput({ appointmentId, date, time })
  if (!inputValidation.ok) {
    return { ok: false, error: inputValidation.error }
  }

  const appointments = getAppointments(customStorage)
  const existing = appointments.find((appt) => appt.id === appointmentId)
  if (!existing) {
    return { ok: false, error: 'Appointment could not be found.' }
  }

  if (!canModifyAppointment(existing)) {
    return {
      ok: false,
      error: `Appointments in "${existing.status}" status cannot be rescheduled.`,
    }
  }

  const doctor = getDoctorById(existing.doctorId, customStorage)
  if (!doctor || !doctor.available) {
    return {
      ok: false,
      error: `${doctor?.name ?? 'This doctor'} is currently unavailable for rescheduling.`,
    }
  }

  const schedules = readEntityCollection(STORAGE_KEYS.SCHEDULES, [], customStorage)
  const breakdown = getSlotBreakdownForDoctor({
    doctor,
    date,
    schedules,
    appointments,
    excludeAppointmentId: appointmentId,
    now,
  })
  const matchedSlot = breakdown.slots.find((slot) => slot.time === time)
  if (!matchedSlot || !matchedSlot.isAvailable) {
    if (matchedSlot?.status === 'past') {
      return { ok: false, error: 'That time slot has already passed today.' }
    }
    if (matchedSlot?.status === 'booked') {
      return {
        ok: false,
        error: 'This doctor already has another appointment at that date and time.',
      }
    }
    return {
      ok: false,
      error: breakdown.reason ?? 'Selected time slot is not available on this date.',
    }
  }

  const conflictCheck = checkBookingConflict({
    patientId: existing.patientId,
    doctorId: existing.doctorId,
    date,
    time,
    appointments,
    excludeAppointmentId: appointmentId,
  })
  if (!conflictCheck.ok) {
    return { ok: false, error: conflictCheck.error }
  }

  const nowIso = now.toISOString()
  const updatedAppointment = {
    ...existing,
    date,
    time,
    status: 'BOOKED',
    tokenId: null,
    updatedAt: nowIso,
  }
  const nextAppointments = appointments.map((appt) =>
    appt.id === appointmentId ? updatedAppointment : appt
  )

  const persistResult = persistAppointmentWithLinkedTokenCancel({
    existing,
    nextAppointments,
    customStorage,
  })
  if (!persistResult.ok) {
    return persistResult
  }

  const patient = getPatientById(existing.patientId, customStorage)
  const notifResult = appendPatientNotification({
    patient,
    title: 'Appointment Rescheduled',
    message: `Rescheduled ${doctor.name} to ${date} at ${time}.`,
    type: 'info',
    nowIso,
    customStorage,
  })

  return {
    ok: true,
    data: updatedAppointment,
    appointments: nextAppointments,
    queueTokens: persistResult.queueTokens,
    notifications: notifResult.notifications,
    warning: notifResult.warning,
    error: null,
  }
}
