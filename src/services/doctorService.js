import {
  readEntityCollection,
  readEntityCollectionResult,
  saveEntityCollection,
  STORAGE_KEYS,
} from './storageService.js'
import { ACTIVE_SLOT_STATUSES } from '../utils/appointmentRules.js'
import { getTodayIso } from '../utils/dateHelpers.js'
import {
  validateDoctorInput,
  validateScheduleSlotsInput,
} from '../utils/validation.js'

function createDoctorId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `doc-${crypto.randomUUID().slice(0, 8)}`
  }
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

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

/**
 * Creates a new fictional doctor profile after validating department reference & unique email.
 */
export function createDoctor(
  {
    name,
    email,
    specialty,
    experience,
    consultationFee,
    departmentId,
    available = true,
  },
  customStorage,
  now = new Date()
) {
  const validation = validateDoctorInput({
    name,
    email,
    specialty,
    experience,
    consultationFee,
    departmentId,
  })
  if (!validation.ok) {
    return { ok: false, error: validation.error }
  }

  const doctorsRead = readEntityCollectionResult(STORAGE_KEYS.DOCTORS, [], customStorage)
  if (!doctorsRead.ok) return { ok: false, error: doctorsRead.error }
  const deptsRead = readEntityCollectionResult(STORAGE_KEYS.DEPARTMENTS, [], customStorage)
  if (!deptsRead.ok) return { ok: false, error: deptsRead.error }
  const usersRead = readEntityCollectionResult(STORAGE_KEYS.USERS, [], customStorage)
  if (!usersRead.ok) return { ok: false, error: usersRead.error }

  const dept = deptsRead.data.find((d) => d.id === departmentId)
  if (!dept) {
    return { ok: false, error: 'Selected department does not exist.' }
  }

  const normalizedEmail = email.trim().toLowerCase()
  const duplicateEmail = doctorsRead.data.some(
    (doc) => doc.email.trim().toLowerCase() === normalizedEmail
  )
  if (duplicateEmail) {
    return { ok: false, error: `A doctor with email "${email.trim()}" already exists.` }
  }

  const duplicateUserEmail = usersRead.data.some(
    (u) => u.email.trim().toLowerCase() === normalizedEmail
  )
  if (duplicateUserEmail) {
    return {
      ok: false,
      error: `Another user account already uses email "${email.trim()}".`,
    }
  }

  const newDoctor = {
    id: createDoctorId(),
    name: name.trim(),
    email: email.trim(),
    specialty: specialty.trim(),
    experience: Number(experience),
    consultationFee: Number(consultationFee),
    available: Boolean(available),
    departmentId,
    profileImage: '',
    createdAt: now.toISOString(),
  }

  const nextDoctors = [...doctorsRead.data, newDoctor]
  const writeResult = saveEntityCollection(STORAGE_KEYS.DOCTORS, nextDoctors, customStorage)
  if (!writeResult.ok) {
    return { ok: false, error: writeResult.error }
  }

  return {
    ok: true,
    data: newDoctor,
    doctors: nextDoctors,
    warning: null,
    error: null,
  }
}

/**
 * Updates a doctor profile and surfaces non-destructive warnings if set unavailable
 * while active upcoming appointments exist.
 */
export function updateDoctor(doctorId, updates, customStorage, now = new Date()) {
  if (!doctorId) {
    return { ok: false, error: 'Doctor reference is missing.' }
  }

  const doctorsRead = readEntityCollectionResult(STORAGE_KEYS.DOCTORS, [], customStorage)
  if (!doctorsRead.ok) return { ok: false, error: doctorsRead.error }
  const deptsRead = readEntityCollectionResult(STORAGE_KEYS.DEPARTMENTS, [], customStorage)
  if (!deptsRead.ok) return { ok: false, error: deptsRead.error }
  const apptsRead = readEntityCollectionResult(STORAGE_KEYS.APPOINTMENTS, [], customStorage)
  if (!apptsRead.ok) return { ok: false, error: apptsRead.error }

  const existing = doctorsRead.data.find((doc) => doc.id === doctorId)
  if (!existing) {
    return { ok: false, error: 'Doctor record could not be found.' }
  }

  const merged = {
    ...existing,
    ...updates,
    name: (updates?.name ?? existing.name).trim(),
    email: (updates?.email ?? existing.email).trim(),
    specialty: (updates?.specialty ?? existing.specialty).trim(),
    experience: Number(updates?.experience ?? existing.experience),
    consultationFee: Number(updates?.consultationFee ?? existing.consultationFee),
    departmentId: updates?.departmentId ?? existing.departmentId,
    available:
      updates?.available === undefined ? existing.available : Boolean(updates.available),
  }

  const validation = validateDoctorInput(merged)
  if (!validation.ok) {
    return { ok: false, error: validation.error }
  }

  if (!deptsRead.data.some((d) => d.id === merged.departmentId)) {
    return { ok: false, error: 'Selected department does not exist.' }
  }

  const duplicateEmail = doctorsRead.data.some(
    (doc) =>
      doc.id !== doctorId &&
      doc.email.trim().toLowerCase() === merged.email.toLowerCase()
  )
  if (duplicateEmail) {
    return { ok: false, error: `Another doctor already uses email "${merged.email}".` }
  }

  const usersRead = readEntityCollectionResult(STORAGE_KEYS.USERS, [], customStorage)
  if (!usersRead.ok) {
    return { ok: false, error: usersRead.error }
  }

  const prevEmailLower = existing.email.trim().toLowerCase()
  const newEmailLower = merged.email.toLowerCase()
  const emailChanged = newEmailLower !== prevEmailLower
  const linkedUser =
    usersRead.data.find(
      (u) => String(u.role).toLowerCase() === 'doctor' && u.doctorId === doctorId
    ) ??
    usersRead.data.find(
      (u) =>
        String(u.role).toLowerCase() === 'doctor' &&
        !u.doctorId &&
        u.email.trim().toLowerCase() === prevEmailLower
    ) ??
    null
  const linkedUserNeedsSync = Boolean(
    linkedUser &&
      (linkedUser.email.trim().toLowerCase() !== newEmailLower || !linkedUser.doctorId)
  )

  let nextUsers
  let previousLinkedUser = null

  if (emailChanged || linkedUserNeedsSync) {
    const userEmailConflict = usersRead.data.some(
      (u) =>
        u.id !== linkedUser?.id && u.email.trim().toLowerCase() === newEmailLower
    )
    if (userEmailConflict) {
      return {
        ok: false,
        error: `Another user account already uses email "${merged.email}".`,
      }
    }

    if (linkedUser && linkedUserNeedsSync) {
      previousLinkedUser = { ...linkedUser }
      nextUsers = usersRead.data.map((u) =>
        u.id === linkedUser.id
          ? { ...u, email: merged.email, doctorId }
          : u
      )
      const userWrite = saveEntityCollection(STORAGE_KEYS.USERS, nextUsers, customStorage)
      if (!userWrite.ok) {
        return { ok: false, error: userWrite.error }
      }
    }
  }

  const nextDoctors = doctorsRead.data.map((doc) =>
    doc.id === doctorId ? merged : doc
  )
  const writeResult = saveEntityCollection(STORAGE_KEYS.DOCTORS, nextDoctors, customStorage)
  if (!writeResult.ok) {
    if (previousLinkedUser) {
      const currentUsersRead = readEntityCollectionResult(
        STORAGE_KEYS.USERS,
        [],
        customStorage
      )
      if (!currentUsersRead.ok) {
        const partialMessage = `${writeResult.error} Linked user email was updated and rollback failed (${currentUsersRead.error}).`
        return {
          ok: false,
          partialWrite: true,
          error: partialMessage,
          warning: partialMessage,
          rollbackError: currentUsersRead.error,
          users: nextUsers,
        }
      }
      const restoredUsers = currentUsersRead.data.map((u) =>
        u.id === previousLinkedUser.id ? previousLinkedUser : u
      )
      const rollbackWrite = saveEntityCollection(
        STORAGE_KEYS.USERS,
        restoredUsers,
        customStorage
      )
      if (!rollbackWrite.ok) {
        const partialMessage = `${writeResult.error} Linked user email was updated and rollback failed (${rollbackWrite.error}).`
        return {
          ok: false,
          partialWrite: true,
          error: partialMessage,
          warning: partialMessage,
          rollbackError: rollbackWrite.error,
          users: currentUsersRead.data,
        }
      }
    }
    return { ok: false, error: writeResult.error }
  }

  const todayIso = getTodayIso(now)
  const affectedAppointments = !merged.available
    ? apptsRead.data.filter(
        (appt) =>
          appt.doctorId === doctorId &&
          appt.date >= todayIso &&
          ACTIVE_SLOT_STATUSES.includes(appt.status)
      )
    : []

  const warning =
    affectedAppointments.length > 0
      ? `${merged.name} is unavailable, while ${affectedAppointments.length} active upcoming appointment(s) remain scheduled and were NOT cancelled.`
      : null

  return {
    ok: true,
    data: merged,
    doctors: nextDoctors,
    ...(Array.isArray(nextUsers) ? { users: nextUsers } : {}),
    affectedAppointments,
    warning,
    error: null,
  }
}

/**
 * Deletes a doctor only if they have no active or historical appointments.
 */
export function deleteDoctor(doctorId, customStorage) {
  if (!doctorId) {
    return { ok: false, error: 'Doctor reference is missing.' }
  }

  const doctorsRead = readEntityCollectionResult(STORAGE_KEYS.DOCTORS, [], customStorage)
  if (!doctorsRead.ok) return { ok: false, error: doctorsRead.error }
  const apptsRead = readEntityCollectionResult(STORAGE_KEYS.APPOINTMENTS, [], customStorage)
  if (!apptsRead.ok) return { ok: false, error: apptsRead.error }

  const existing = doctorsRead.data.find((doc) => doc.id === doctorId)
  if (!existing) {
    return { ok: false, error: 'Doctor record could not be found.' }
  }

  const doctorAppts = apptsRead.data.filter((appt) => appt.doctorId === doctorId)
  const activeAppts = doctorAppts.filter((appt) =>
    ACTIVE_SLOT_STATUSES.includes(appt.status)
  )
  if (activeAppts.length > 0) {
    return {
      ok: false,
      error: `Cannot delete ${existing.name} because they have ${activeAppts.length} active appointment(s). Mark them unavailable or resolve those visits first.`,
    }
  }
  if (doctorAppts.length > 0) {
    return {
      ok: false,
      error: `Cannot delete ${existing.name} because ${doctorAppts.length} historical appointment record(s) reference them. Mark them unavailable instead.`,
    }
  }

  const nextDoctors = doctorsRead.data.filter((doc) => doc.id !== doctorId)
  const writeResult = saveEntityCollection(STORAGE_KEYS.DOCTORS, nextDoctors, customStorage)
  if (!writeResult.ok) {
    return { ok: false, error: writeResult.error }
  }

  return {
    ok: true,
    data: existing,
    doctors: nextDoctors,
    warning: null,
    error: null,
  }
}
