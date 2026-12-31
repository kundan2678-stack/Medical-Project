import {
  readEntityCollection,
  saveEntityCollection,
  STORAGE_KEYS,
} from './storageService.js'
import { ACTIVE_SLOT_STATUSES } from '../utils/appointmentRules.js'
import { getTodayIso } from '../utils/dateHelpers.js'
import { validateScheduleSlotsInput } from '../utils/validation.js'

export function getDoctors(customStorage) {
  return readEntityCollection(STORAGE_KEYS.DOCTORS, [], customStorage)
}

export function getDoctorById(id, customStorage) {
  if (!id) return null
  return getDoctors(customStorage).find((doc) => doc.id === id) ?? null
}

export function getDepartments(customStorage) {
  return readEntityCollection(STORAGE_KEYS.DEPARTMENTS, [], customStorage)
}

export function getDoctorsByDepartment(departmentId, customStorage) {
  if (!departmentId) return getDoctors(customStorage)
  return getDoctors(customStorage).filter((doc) => doc.departmentId === departmentId)
}

/**
 * Pure filter and sort helper shared by `searchDoctors` and `DoctorDirectoryPage`.
 */
export function filterAndSortDoctors(
  doctors = [],
  { query = '', departmentId = '', availableOnly = false, sortBy = 'name-asc' } = {}
) {
  const normalizedQuery = query.trim().toLowerCase()

  const filtered = doctors.filter((doctor) => {
    if (departmentId && doctor.departmentId !== departmentId) {
      return false
    }
    if (availableOnly && !doctor.available) {
      return false
    }
    if (normalizedQuery) {
      const nameMatch = doctor.name.toLowerCase().includes(normalizedQuery)
      const specialtyMatch = doctor.specialty.toLowerCase().includes(normalizedQuery)
      if (!nameMatch && !specialtyMatch) {
        return false
      }
    }
    return true
  })

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'experience-desc':
        return b.experience - a.experience || a.name.localeCompare(b.name)
      case 'fee-asc':
        return a.consultationFee - b.consultationFee || a.name.localeCompare(b.name)
      case 'fee-desc':
        return b.consultationFee - a.consultationFee || a.name.localeCompare(b.name)
      case 'name-asc':
      default:
        return a.name.localeCompare(b.name)
    }
  })
}

/**
 * Filters and sorts doctors from storage for the Doctor Directory.
 */
export function searchDoctors(filters = {}, customStorage) {
  return filterAndSortDoctors(getDoctors(customStorage), filters)
}

/**
 * Updates `doctor.available` non-destructively and reports active upcoming appointments
 * if the doctor is marked unavailable.
 */
export function updateDoctorAvailability(
  doctorId,
  available,
  customStorage,
  now = new Date()
) {
  const doctors = getDoctors(customStorage)
  const existing = doctors.find((doc) => doc.id === doctorId)
  if (!existing) {
    return { ok: false, error: 'Doctor record could not be found.' }
  }

  const nextAvailable = Boolean(available)
  const updatedDoctor = { ...existing, available: nextAvailable }
  const nextDoctors = doctors.map((doc) => (doc.id === doctorId ? updatedDoctor : doc))

  const writeResult = saveEntityCollection(STORAGE_KEYS.DOCTORS, nextDoctors, customStorage)
  if (!writeResult.ok) {
    return { ok: false, error: writeResult.error }
  }

  const todayIso = getTodayIso(now)
  const appointments = readEntityCollection(STORAGE_KEYS.APPOINTMENTS, [], customStorage)
  const affectedAppointments = !nextAvailable
    ? appointments.filter(
        (appt) =>
          appt.doctorId === doctorId &&
          appt.date >= todayIso &&
          ACTIVE_SLOT_STATUSES.includes(appt.status)
      )
    : []

  const warning =
    affectedAppointments.length > 0
      ? `${updatedDoctor.name} marked unavailable, but ${affectedAppointments.length} active upcoming appointment(s) remain scheduled and were NOT automatically cancelled.`
      : null

  return {
    ok: true,
    data: updatedDoctor,
    doctors: nextDoctors,
    affectedAppointments,
    warning,
    error: null,
  }
}

/**
 * Upserts a DoctorSchedule record for `(doctorId, date)` without altering existing
 * active appointments, returning a warning listing any impacted appointments.
 */
export function saveDoctorSchedule(
  { doctorId, date, availableSlots },
  customStorage
) {
  const validation = validateScheduleSlotsInput({ doctorId, date, availableSlots })
  if (!validation.ok) {
    return { ok: false, error: validation.error }
  }

  const doctor = getDoctorById(doctorId, customStorage)
  if (!doctor) {
    return { ok: false, error: 'Doctor record could not be found.' }
  }

  const normalizedSlots = Array.from(new Set(availableSlots)).sort()
  const schedules = readEntityCollection(STORAGE_KEYS.SCHEDULES, [], customStorage)
  const existingSchedule = schedules.find(
    (entry) => entry.doctorId === doctorId && entry.date === date
  )

  let nextSchedule
  let nextSchedules
  if (existingSchedule) {
    nextSchedule = { ...existingSchedule, availableSlots: normalizedSlots }
    nextSchedules = schedules.map((entry) =>
      entry.id === existingSchedule.id ? nextSchedule : entry
    )
  } else {
    nextSchedule = {
      id: `sched-${doctorId}-${date}`,
      doctorId,
      date,
      startTime: normalizedSlots[0] ?? '09:00',
      endTime: normalizedSlots[normalizedSlots.length - 1] ?? '17:00',
      slotDuration: 30,
      availableSlots: normalizedSlots,
    }
    nextSchedules = [...schedules, nextSchedule]
  }

  const writeResult = saveEntityCollection(
    STORAGE_KEYS.SCHEDULES,
    nextSchedules,
    customStorage
  )
  if (!writeResult.ok) {
    return { ok: false, error: writeResult.error }
  }

  const appointments = readEntityCollection(STORAGE_KEYS.APPOINTMENTS, [], customStorage)
  const slotSet = new Set(normalizedSlots)
  const affectedAppointments = appointments.filter((appt) => {
    if (
      appt.doctorId !== doctorId ||
      appt.date !== date ||
      !ACTIVE_SLOT_STATUSES.includes(appt.status)
    ) {
      return false
    }
    if (normalizedSlots.length === 0) return true
    return !appt.isWalkIn && !slotSet.has(appt.time)
  })

  const warning =
    affectedAppointments.length > 0
      ? `Schedule saved for ${date}, but ${affectedAppointments.length} active appointment(s) are affected and were kept intact (not auto-cancelled).`
      : null

  return {
    ok: true,
    data: nextSchedule,
    schedules: nextSchedules,
    affectedAppointments,
    warning,
    error: null,
  }
}
