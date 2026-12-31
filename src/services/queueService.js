import { format } from 'date-fns'
import { getDoctorById, getDoctors } from './doctorService.js'
import { createPatient, getPatientById } from './patientService.js'
import {
  readEntityCollection,
  readEntityCollectionResult,
  saveEntityCollection,
  STORAGE_KEYS,
} from './storageService.js'
import { getTodayIso } from '../utils/dateHelpers.js'
import {
  generateNextTokenNumber,
  getNextWaitingToken,
  sortWaitingTokens,
  validateQueueTransition,
} from '../utils/queueRules.js'
import { validateWalkInInput } from '../utils/validation.js'

function createId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

function appendQueueNotification({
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
      warning: `Queue updated, but notification could not be saved: ${writeResult.error}`,
    }
  }

  return { notifications: nextNotifications, warning: null }
}

/**
 * Removes newly inserted records by ID using status-aware `readEntityCollectionResult`
 * so a read failure never overwrites a collection with `[]`.
 */
function rollbackInsertedRecord(storageKey, insertedId, customStorage) {
  const readResult = readEntityCollectionResult(storageKey, [], customStorage)
  if (!readResult.ok) {
    return { ok: false, error: readResult.error, data: null }
  }
  const nextItems = readResult.data.filter((item) => item.id !== insertedId)
  const writeResult = saveEntityCollection(storageKey, nextItems, customStorage)
  if (!writeResult.ok) {
    return { ok: false, error: writeResult.error, data: readResult.data }
  }
  return { ok: true, error: null, data: nextItems }
}

/**
 * Restores a single modified record by ID using status-aware `readEntityCollectionResult`.
 */
function rollbackModifiedRecord(storageKey, previousRecord, customStorage) {
  const readResult = readEntityCollectionResult(storageKey, [], customStorage)
  if (!readResult.ok) {
    return { ok: false, error: readResult.error, data: null }
  }
  const nextItems = readResult.data.map((item) =>
    item.id === previousRecord.id ? previousRecord : item
  )
  const writeResult = saveEntityCollection(storageKey, nextItems, customStorage)
  if (!writeResult.ok) {
    return { ok: false, error: writeResult.error, data: readResult.data }
  }
  return { ok: true, error: null, data: nextItems }
}

export function getQueueByDoctor(doctorId, queueDate, customStorage) {
  const tokens = readEntityCollection(STORAGE_KEYS.QUEUE_TOKENS, [], customStorage)
  const filtered = tokens.filter(
    (token) =>
      (!doctorId || token.doctorId === doctorId) &&
      (!queueDate || token.queueDate === queueDate)
  )
  return sortWaitingTokens(filtered)
}

export function getNextPatient(doctorId, queueDate, customStorage) {
  if (!doctorId || !queueDate) return null
  const queueTokens = readEntityCollection(STORAGE_KEYS.QUEUE_TOKENS, [], customStorage)
  return getNextWaitingToken({ doctorId, queueDate, queueTokens })
}

/**
 * Checks in a BOOKED appointment scheduled for today, generating a unique daily QueueToken.
 */
export function checkInAppointment(appointmentId, customStorage, now = new Date()) {
  if (!appointmentId) {
    return { ok: false, error: 'Appointment reference is missing.' }
  }

  const todayIso = getTodayIso(now)
  const appointments = readEntityCollection(STORAGE_KEYS.APPOINTMENTS, [], customStorage)
  const existing = appointments.find((appt) => appt.id === appointmentId)
  if (!existing) {
    return { ok: false, error: 'Appointment could not be found.' }
  }
  if (existing.date !== todayIso) {
    return {
      ok: false,
      error: `Check-in is only allowed for today's visits (this visit is scheduled for ${existing.date}).`,
    }
  }
  if (existing.status !== 'BOOKED') {
    return {
      ok: false,
      error: `Only BOOKED appointments can check in (current status: ${existing.status}).`,
    }
  }

  const queueTokens = readEntityCollection(STORAGE_KEYS.QUEUE_TOKENS, [], customStorage)
  const activeExistingToken = existing.tokenId
    ? queueTokens.find(
        (t) => t.id === existing.tokenId && t.status !== 'CANCELLED'
      )
    : queueTokens.find(
        (t) => t.appointmentId === existing.id && t.status !== 'CANCELLED'
      )
  if (activeExistingToken) {
    return {
      ok: false,
      error: `Appointment already has active token ${activeExistingToken.tokenNumber}.`,
    }
  }

  const doctors = getDoctors(customStorage)
  const tokenNumber = generateNextTokenNumber({
    doctorId: existing.doctorId,
    queueDate: todayIso,
    queueTokens,
    doctors,
  })

  const nowIso = now.toISOString()
  const newToken = {
    id: createId('tok'),
    appointmentId: existing.id,
    doctorId: existing.doctorId,
    patientId: existing.patientId,
    tokenNumber,
    queueDate: todayIso,
    status: 'WAITING',
    createdAt: nowIso,
  }

  const nextQueueTokens = [...queueTokens, newToken]
  const tokenWrite = saveEntityCollection(
    STORAGE_KEYS.QUEUE_TOKENS,
    nextQueueTokens,
    customStorage
  )
  if (!tokenWrite.ok) {
    return { ok: false, error: tokenWrite.error }
  }

  const updatedAppointment = {
    ...existing,
    status: 'WAITING',
    tokenId: newToken.id,
    updatedAt: nowIso,
  }
  const nextAppointments = appointments.map((appt) =>
    appt.id === existing.id ? updatedAppointment : appt
  )
  const apptWrite = saveEntityCollection(
    STORAGE_KEYS.APPOINTMENTS,
    nextAppointments,
    customStorage
  )

  if (!apptWrite.ok) {
    const rollback = rollbackInsertedRecord(
      STORAGE_KEYS.QUEUE_TOKENS,
      newToken.id,
      customStorage
    )
    if (!rollback.ok) {
      const partialMessage = `${apptWrite.error} Token ${newToken.tokenNumber} was created and rollback failed (${rollback.error}); retry check-in or reset demo data.`
      return {
        ok: false,
        partialWrite: true,
        error: partialMessage,
        warning: partialMessage,
        rollbackError: rollback.error,
        queueTokens: rollback.data,
      }
    }
    return { ok: false, error: apptWrite.error }
  }

  const patient = getPatientById(existing.patientId, customStorage)
  const doctor = getDoctorById(existing.doctorId, customStorage)
  const notifResult = appendQueueNotification({
    patient,
    title: 'Checked In — Token Assigned',
    message: `Checked in for ${doctor?.name ?? 'your doctor'}. Token ${newToken.tokenNumber} is Waiting.`,
    type: 'info',
    nowIso,
    customStorage,
  })

  return {
    ok: true,
    data: { appointment: updatedAppointment, token: newToken },
    appointments: nextAppointments,
    queueTokens: nextQueueTokens,
    notifications: notifResult.notifications,
    warning: notifResult.warning,
    error: null,
  }
}

/**
 * Registers a fictional walk-in patient, generates a daily QueueToken, and creates
 * a WAITING appointment (`isWalkIn: true`) if the doctor is available and open today.
 */
export function registerWalkIn(
  { name, age, phone, gender, doctorId },
  customStorage,
  now = new Date()
) {
  const inputCheck = validateWalkInInput({ name, age, phone, gender, doctorId })
  if (!inputCheck.ok) {
    return { ok: false, error: inputCheck.error }
  }

  const doctor = getDoctorById(doctorId, customStorage)
  if (!doctor) {
    return { ok: false, error: 'Selected doctor could not be found.' }
  }
  if (!doctor.available) {
    return { ok: false, error: `${doctor.name} is currently marked unavailable.` }
  }

  const todayIso = getTodayIso(now)
  const schedules = readEntityCollection(STORAGE_KEYS.SCHEDULES, [], customStorage)
  const todaySchedule = schedules.find(
    (entry) => entry.doctorId === doctor.id && entry.date === todayIso
  )
  if (
    todaySchedule &&
    Array.isArray(todaySchedule.availableSlots) &&
    todaySchedule.availableSlots.length === 0
  ) {
    return {
      ok: false,
      error: `${doctor.name} is closed today (no walk-ins accepted on closed dates).`,
    }
  }

  const patientResult = createPatient(
    { name, age, phone, gender, userId: '' },
    customStorage,
    now
  )
  if (!patientResult.ok) {
    return { ok: false, error: patientResult.error }
  }
  const newPatient = patientResult.data

  const doctors = getDoctors(customStorage)
  const queueTokens = readEntityCollection(STORAGE_KEYS.QUEUE_TOKENS, [], customStorage)
  const appointments = readEntityCollection(STORAGE_KEYS.APPOINTMENTS, [], customStorage)
  const nowIso = now.toISOString()

  const newAppointmentId = createId('apt')
  const tokenNumber = generateNextTokenNumber({
    doctorId: doctor.id,
    queueDate: todayIso,
    queueTokens,
    doctors,
  })
  const newToken = {
    id: createId('tok'),
    appointmentId: newAppointmentId,
    doctorId: doctor.id,
    patientId: newPatient.id,
    tokenNumber,
    queueDate: todayIso,
    status: 'WAITING',
    createdAt: nowIso,
  }

  const nextQueueTokens = [...queueTokens, newToken]
  const tokenWrite = saveEntityCollection(
    STORAGE_KEYS.QUEUE_TOKENS,
    nextQueueTokens,
    customStorage
  )
  if (!tokenWrite.ok) {
    const patRollback = rollbackInsertedRecord(
      STORAGE_KEYS.PATIENTS,
      newPatient.id,
      customStorage
    )
    if (!patRollback.ok) {
      const partialMessage = `${tokenWrite.error} Walk-in patient was created and rollback failed (${patRollback.error}).`
      return {
        ok: false,
        partialWrite: true,
        error: partialMessage,
        warning: partialMessage,
        rollbackError: patRollback.error,
        patients: patRollback.data,
      }
    }
    return { ok: false, error: tokenWrite.error }
  }

  const newAppointment = {
    id: newAppointmentId,
    patientId: newPatient.id,
    doctorId: doctor.id,
    departmentId: doctor.departmentId,
    date: todayIso,
    time: format(now, 'HH:mm'),
    isWalkIn: true,
    status: 'WAITING',
    tokenId: newToken.id,
    createdAt: nowIso,
    updatedAt: nowIso,
  }
  const nextAppointments = [newAppointment, ...appointments]
  const apptWrite = saveEntityCollection(
    STORAGE_KEYS.APPOINTMENTS,
    nextAppointments,
    customStorage
  )

  if (!apptWrite.ok) {
    const tokRollback = rollbackInsertedRecord(
      STORAGE_KEYS.QUEUE_TOKENS,
      newToken.id,
      customStorage
    )
    const patRollback = rollbackInsertedRecord(
      STORAGE_KEYS.PATIENTS,
      newPatient.id,
      customStorage
    )
    if (!tokRollback.ok || !patRollback.ok) {
      const rollbackErr = [tokRollback.error, patRollback.error].filter(Boolean).join(' ')
      const partialMessage = `${apptWrite.error} Walk-in rollback failed (${rollbackErr}).`
      return {
        ok: false,
        partialWrite: true,
        error: partialMessage,
        warning: partialMessage,
        rollbackError: rollbackErr,
        queueTokens: tokRollback.data,
        patients: patRollback.data,
      }
    }
    return { ok: false, error: apptWrite.error }
  }

  return {
    ok: true,
    data: { patient: newPatient, appointment: newAppointment, token: newToken },
    patients: patientResult.patients,
    appointments: nextAppointments,
    queueTokens: nextQueueTokens,
    warning: null,
    error: null,
  }
}

function updateAppointmentAndTokenStatus({
  appointmentId,
  nextStatus,
  customStorage,
  now = new Date(),
}) {
  if (!appointmentId) {
    return { ok: false, error: 'Appointment reference is missing.' }
  }

  const appointments = readEntityCollection(STORAGE_KEYS.APPOINTMENTS, [], customStorage)
  const existing = appointments.find((appt) => appt.id === appointmentId)
  if (!existing) {
    return { ok: false, error: 'Appointment could not be found.' }
  }

  const queueTokens = readEntityCollection(STORAGE_KEYS.QUEUE_TOKENS, [], customStorage)
  const linkedToken = existing.tokenId
    ? queueTokens.find((t) => t.id === existing.tokenId) ?? null
    : null

  const transitionCheck = validateQueueTransition({
    currentStatus: existing.status,
    nextStatus,
    doctorId: existing.doctorId,
    queueDate: linkedToken?.queueDate ?? existing.date,
    queueTokens,
    excludeTokenId: linkedToken?.id ?? null,
  })
  if (!transitionCheck.ok) {
    return { ok: false, error: transitionCheck.error }
  }

  const nowIso = now.toISOString()
  let previousToken = null
  let nextQueueTokens = queueTokens
  let updatedToken = linkedToken

  if (linkedToken && linkedToken.status !== nextStatus) {
    previousToken = { ...linkedToken }
    updatedToken = { ...linkedToken, status: nextStatus }
    nextQueueTokens = queueTokens.map((t) =>
      t.id === linkedToken.id ? updatedToken : t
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

  const updatedAppointment = {
    ...existing,
    status: nextStatus,
    updatedAt: nowIso,
  }
  const nextAppointments = appointments.map((appt) =>
    appt.id === existing.id ? updatedAppointment : appt
  )

  const apptWrite = saveEntityCollection(
    STORAGE_KEYS.APPOINTMENTS,
    nextAppointments,
    customStorage
  )
  if (!apptWrite.ok) {
    if (previousToken) {
      const rollback = rollbackModifiedRecord(
        STORAGE_KEYS.QUEUE_TOKENS,
        previousToken,
        customStorage
      )
      if (!rollback.ok) {
        const partialMessage = `${apptWrite.error} Token ${previousToken.tokenNumber} updated to ${nextStatus} and rollback failed (${rollback.error}); retry to finish updating the appointment.`
        return {
          ok: false,
          partialWrite: true,
          error: partialMessage,
          warning: partialMessage,
          rollbackError: rollback.error,
          queueTokens: rollback.data,
        }
      }
    }
    return { ok: false, error: apptWrite.error }
  }

  const patient = getPatientById(existing.patientId, customStorage)
  const doctor = getDoctorById(existing.doctorId, customStorage)
  const notifResult = appendQueueNotification({
    patient,
    title: `Visit ${nextStatus.replace('_', ' ')}`,
    message: `Your visit with ${doctor?.name ?? 'your doctor'}${updatedToken ? ` (${updatedToken.tokenNumber})` : ''} is now ${nextStatus.replace('_', ' ')}.`,
    type: nextStatus === 'COMPLETED' ? 'success' : nextStatus === 'CANCELLED' ? 'warning' : 'info',
    nowIso,
    customStorage,
  })

  return {
    ok: true,
    data: { appointment: updatedAppointment, token: updatedToken },
    appointments: nextAppointments,
    queueTokens: nextQueueTokens,
    notifications: notifResult.notifications,
    warning: notifResult.warning,
    error: null,
  }
}

export function callNextPatient(
  doctorId,
  queueDate,
  customStorage,
  now = new Date()
) {
  const nextToken = getNextPatient(doctorId, queueDate, customStorage)
  if (!nextToken) {
    return {
      ok: false,
      error: 'No waiting patients are currently queued for this doctor on this date.',
    }
  }
  return updateAppointmentAndTokenStatus({
    appointmentId: nextToken.appointmentId,
    nextStatus: 'CALLED',
    customStorage,
    now,
  })
}

export function startConsultation(appointmentId, customStorage, now = new Date()) {
  return updateAppointmentAndTokenStatus({
    appointmentId,
    nextStatus: 'IN_CONSULTATION',
    customStorage,
    now,
  })
}

export function completeConsultation(appointmentId, customStorage, now = new Date()) {
  return updateAppointmentAndTokenStatus({
    appointmentId,
    nextStatus: 'COMPLETED',
    customStorage,
    now,
  })
}

export function cancelQueueEntry(appointmentId, customStorage, now = new Date()) {
  return updateAppointmentAndTokenStatus({
    appointmentId,
    nextStatus: 'CANCELLED',
    customStorage,
    now,
  })
}
