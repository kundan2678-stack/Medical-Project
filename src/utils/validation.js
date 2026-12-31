import { isValid, parseISO } from 'date-fns'

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const TIME_SLOT_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/

export function isValidDateIso(dateStr) {
  if (typeof dateStr !== 'string' || !ISO_DATE_PATTERN.test(dateStr)) {
    return false
  }
  const parsed = parseISO(dateStr)
  if (!isValid(parsed)) return false
  const [year, month, day] = dateStr.split('-').map(Number)
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() + 1 === month &&
    parsed.getDate() === day
  )
}

export function isValidTimeSlot(timeStr) {
  return typeof timeStr === 'string' && TIME_SLOT_PATTERN.test(timeStr)
}

export function validateBookingInput({ patientId, doctorId, date, time }) {
  if (!patientId || typeof patientId !== 'string') {
    return { ok: false, error: 'A valid patient profile is required to book.' }
  }
  if (!doctorId || typeof doctorId !== 'string') {
    return { ok: false, error: 'Please select a doctor.' }
  }
  if (!isValidDateIso(date)) {
    return { ok: false, error: 'Please choose a valid appointment date.' }
  }
  if (!isValidTimeSlot(time)) {
    return { ok: false, error: 'Please choose a valid appointment time slot.' }
  }
  return { ok: true, error: null }
}

export function validateRescheduleInput({ appointmentId, date, time }) {
  if (!appointmentId || typeof appointmentId !== 'string') {
    return { ok: false, error: 'Appointment reference is missing.' }
  }
  if (!isValidDateIso(date)) {
    return { ok: false, error: 'Please choose a valid appointment date.' }
  }
  if (!isValidTimeSlot(time)) {
    return { ok: false, error: 'Please choose a valid appointment time slot.' }
  }
  return { ok: true, error: null }
}
