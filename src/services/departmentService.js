import {
  readEntityCollection,
  readEntityCollectionResult,
  saveEntityCollection,
  STORAGE_KEYS,
} from './storageService.js'
import { validateDepartmentInput } from '../utils/validation.js'

function createDepartmentId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `dept-${crypto.randomUUID().slice(0, 8)}`
  }
  return `dept-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

export function getDepartments(customStorage) {
  return readEntityCollection(STORAGE_KEYS.DEPARTMENTS, [], customStorage)
}

export function getDepartmentById(id, customStorage) {
  if (!id) return null
  return getDepartments(customStorage).find((dept) => dept.id === id) ?? null
}

/**
 * Creates a new clinic department after checking uniqueness via status-aware reads.
 */
export function createDepartment({ name, description, isActive = true }, customStorage) {
  const validation = validateDepartmentInput({ name, description })
  if (!validation.ok) {
    return { ok: false, error: validation.error }
  }

  const deptsRead = readEntityCollectionResult(STORAGE_KEYS.DEPARTMENTS, [], customStorage)
  if (!deptsRead.ok) {
    return { ok: false, error: deptsRead.error }
  }

  const trimmedName = name.trim()
  const duplicate = deptsRead.data.some(
    (dept) => dept.name.trim().toLowerCase() === trimmedName.toLowerCase()
  )
  if (duplicate) {
    return { ok: false, error: `A department named "${trimmedName}" already exists.` }
  }

  const newDepartment = {
    id: createDepartmentId(),
    name: trimmedName,
    description: description.trim(),
    isActive: Boolean(isActive),
  }
  const nextDepartments = [...deptsRead.data, newDepartment]

  const writeResult = saveEntityCollection(
    STORAGE_KEYS.DEPARTMENTS,
    nextDepartments,
    customStorage
  )
  if (!writeResult.ok) {
    return { ok: false, error: writeResult.error }
  }

  return {
    ok: true,
    data: newDepartment,
    departments: nextDepartments,
    warning: null,
    error: null,
  }
}

/**
 * Updates a department and warns non-destructively if deactivated while doctors remain assigned.
 */
export function updateDepartment(id, { name, description, isActive }, customStorage) {
  if (!id) {
    return { ok: false, error: 'Department reference is missing.' }
  }
  const validation = validateDepartmentInput({ name, description })
  if (!validation.ok) {
    return { ok: false, error: validation.error }
  }

  const deptsRead = readEntityCollectionResult(STORAGE_KEYS.DEPARTMENTS, [], customStorage)
  if (!deptsRead.ok) {
    return { ok: false, error: deptsRead.error }
  }
  const doctorsRead = readEntityCollectionResult(STORAGE_KEYS.DOCTORS, [], customStorage)
  if (!doctorsRead.ok) {
    return { ok: false, error: doctorsRead.error }
  }

  const existing = deptsRead.data.find((dept) => dept.id === id)
  if (!existing) {
    return { ok: false, error: 'Department could not be found.' }
  }

  const trimmedName = name.trim()
  const duplicate = deptsRead.data.some(
    (dept) =>
      dept.id !== id && dept.name.trim().toLowerCase() === trimmedName.toLowerCase()
  )
  if (duplicate) {
    return { ok: false, error: `Another department named "${trimmedName}" already exists.` }
  }

  const nextIsActive = isActive === undefined ? existing.isActive : Boolean(isActive)
  const updatedDepartment = {
    ...existing,
    name: trimmedName,
    description: description.trim(),
    isActive: nextIsActive,
  }
  const nextDepartments = deptsRead.data.map((dept) =>
    dept.id === id ? updatedDepartment : dept
  )

  const writeResult = saveEntityCollection(
    STORAGE_KEYS.DEPARTMENTS,
    nextDepartments,
    customStorage
  )
  if (!writeResult.ok) {
    return { ok: false, error: writeResult.error }
  }

  const assignedDoctors = doctorsRead.data.filter((doc) => doc.departmentId === id)
  const warning =
    !nextIsActive && assignedDoctors.length > 0
      ? `${updatedDepartment.name} marked inactive, while ${assignedDoctors.length} assigned doctor(s) remain linked.`
      : null

  return {
    ok: true,
    data: updatedDepartment,
    departments: nextDepartments,
    warning,
    error: null,
  }
}

/**
 * Deletes a department only when no doctors or appointments reference it.
 */
export function deleteDepartment(id, customStorage) {
  if (!id) {
    return { ok: false, error: 'Department reference is missing.' }
  }

  const deptsRead = readEntityCollectionResult(STORAGE_KEYS.DEPARTMENTS, [], customStorage)
  if (!deptsRead.ok) return { ok: false, error: deptsRead.error }
  const doctorsRead = readEntityCollectionResult(STORAGE_KEYS.DOCTORS, [], customStorage)
  if (!doctorsRead.ok) return { ok: false, error: doctorsRead.error }
  const apptsRead = readEntityCollectionResult(STORAGE_KEYS.APPOINTMENTS, [], customStorage)
  if (!apptsRead.ok) return { ok: false, error: apptsRead.error }

  const existing = deptsRead.data.find((dept) => dept.id === id)
  if (!existing) {
    return { ok: false, error: 'Department could not be found.' }
  }

  const assignedDoctors = doctorsRead.data.filter((doc) => doc.departmentId === id)
  if (assignedDoctors.length > 0) {
    return {
      ok: false,
      error: `Cannot delete "${existing.name}" because ${assignedDoctors.length} doctor(s) are assigned to it. Reassign those doctors first.`,
    }
  }

  const linkedAppointments = apptsRead.data.filter((appt) => appt.departmentId === id)
  if (linkedAppointments.length > 0) {
    return {
      ok: false,
      error: `Cannot delete "${existing.name}" because ${linkedAppointments.length} appointment record(s) reference it. Mark it inactive instead.`,
    }
  }

  const nextDepartments = deptsRead.data.filter((dept) => dept.id !== id)
  const writeResult = saveEntityCollection(
    STORAGE_KEYS.DEPARTMENTS,
    nextDepartments,
    customStorage
  )
  if (!writeResult.ok) {
    return { ok: false, error: writeResult.error }
  }

  return {
    ok: true,
    data: existing,
    departments: nextDepartments,
    warning: null,
    error: null,
  }
}
