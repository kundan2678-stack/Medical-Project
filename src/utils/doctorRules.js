/**
 * Pure filter and sort helper for clinic doctor directories.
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
