import { readEntityCollection, STORAGE_KEYS } from './storageService.js'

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
