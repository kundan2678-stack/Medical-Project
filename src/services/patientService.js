import {
  readEntityCollection,
  saveEntityCollection,
  STORAGE_KEYS,
} from './storageService.js'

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
  if (typeof name !== 'string' || name.trim().length < 2) {
    return { ok: false, error: 'Patient full name is required.' }
  }
  const numericAge = Number(age)
  if (!Number.isInteger(numericAge) || numericAge < 1 || numericAge > 120) {
    return { ok: false, error: 'Patient age must be between 1 and 120.' }
  }

  const patients = getPatients(customStorage)
  const newPatient = {
    id: createPatientId(),
    userId,
    name: name.trim(),
    age: numericAge,
    phone: String(phone ?? '').trim(),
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
