import {
  readEntityCollection,
  saveEntityCollection,
  STORAGE_KEYS,
} from './storageService.js'
import {
  isValidGender,
  isValidIndianMobile,
  normalizePersonName,
  parseValidPatientAge,
  validatePersonName,
} from '../utils/validation.js'

function createPatientId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `pat-${crypto.randomUUID().slice(0, 8)}`
  }
  return `pat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

export function getPatients(customStorage) {
  return readEntityCollection(STORAGE_KEYS.PATIENTS, [], customStorage)
}

export function getPatientById(id, customStorage) {
  if (!id) return null
  return getPatients(customStorage).find((patient) => patient.id === id) ?? null
}

export function getPatientByUserId(userId, customStorage) {
  if (!userId) return null
  return getPatients(customStorage).find((patient) => patient.userId === userId) ?? null
}

/**
 * Registers a fictional patient record via storageService.
 */
export function createPatient(
  { name, age, phone, gender, userId = '' },
  customStorage,
  now = new Date()
) {
  const nameCheck = validatePersonName(name, 'Patient full name')
  if (!nameCheck.ok) {
    return { ok: false, error: nameCheck.error }
  }
  const numericAge = parseValidPatientAge(age)
  if (numericAge === null) {
    return { ok: false, error: 'Patient age must be between 1 and 120.' }
  }
  if (!isValidIndianMobile(phone)) {
    return {
      ok: false,
      error:
        'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
    }
  }
  if (!isValidGender(gender)) {
    return { ok: false, error: 'Please select a gender option.' }
  }

  const patients = getPatients(customStorage)
  const newPatient = {
    id: createPatientId(),
    userId,
    name: normalizePersonName(name),
    age: numericAge,
    phone: phone.trim(),
    gender,
    createdAt: now.toISOString(),
  }

  const nextPatients = [...patients, newPatient]
  const writeResult = saveEntityCollection(STORAGE_KEYS.PATIENTS, nextPatients, customStorage)
  if (!writeResult.ok) {
    return { ok: false, error: writeResult.error }
  }

  return {
    ok: true,
    data: newPatient,
    patients: nextPatients,
    error: null,
  }
}
