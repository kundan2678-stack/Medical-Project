import { readEntityCollection, STORAGE_KEYS } from './storageService.js'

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
