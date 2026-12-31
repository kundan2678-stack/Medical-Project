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

const PHONE_PATTERN = /^[0-9+\-\s()]{7,20}$/

export function validateWalkInInput({ name, age, phone, gender, doctorId }) {
  if (typeof name !== 'string' || name.trim().length < 2) {
    return { ok: false, error: 'Please enter the patient full name (at least 2 characters).' }
  }
  const numericAge = Number(age)
  if (!Number.isInteger(numericAge) || numericAge < 1 || numericAge > 120) {
    return { ok: false, error: 'Please enter a valid age between 1 and 120.' }
  }
  if (typeof phone !== 'string' || !PHONE_PATTERN.test(phone.trim())) {
    return { ok: false, error: 'Please enter a valid demo phone number (e.g., 555-0188).' }
  }
  if (!['Female', 'Male', 'Other'].includes(gender)) {
    return { ok: false, error: 'Please select a gender option.' }
  }
  if (!doctorId || typeof doctorId !== 'string') {
    return { ok: false, error: 'Please select an available doctor for the walk-in visit.' }
  }
  return { ok: true, error: null }
}

export function validateScheduleSlotsInput({ doctorId, date, availableSlots }) {
  if (!doctorId || typeof doctorId !== 'string') {
    return { ok: false, error: 'Doctor reference is missing.' }
  }
  if (!isValidDateIso(date)) {
    return { ok: false, error: 'Please select a valid schedule date.' }
  }
  if (!Array.isArray(availableSlots)) {
    return { ok: false, error: 'Available slots must be a list.' }
  }
  for (const slot of availableSlots) {
    if (!isValidTimeSlot(slot)) {
      return { ok: false, error: `Invalid time slot "${slot}".` }
    }
  }
  return { ok: true, error: null }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateDepartmentInput({ name, description }) {
  if (typeof name !== 'string' || name.trim().length < 2) {
    return { ok: false, error: 'Department name must be at least 2 characters.' }
  }
  if (typeof description !== 'string' || description.trim().length < 4) {
    return { ok: false, error: 'Department description must be at least 4 characters.' }
  }
  return { ok: true, error: null }
}

export function validateDoctorInput({
  name,
  email,
  specialty,
  experience,
  consultationFee,
  departmentId,
}) {
  if (typeof name !== 'string' || name.trim().length < 2) {
    return { ok: false, error: 'Doctor full name must be at least 2 characters.' }
  }
  if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
    return { ok: false, error: 'Please enter a valid demo email address.' }
  }
  if (typeof specialty !== 'string' || specialty.trim().length < 2) {
    return { ok: false, error: 'Please specify a medical specialty.' }
  }
  const expNum = Number(experience)
  if (!Number.isInteger(expNum) || expNum < 0 || expNum > 70) {
    return { ok: false, error: 'Experience must be a whole number between 0 and 70 years.' }
  }
  const feeNum = Number(consultationFee)
  if (!Number.isFinite(feeNum) || feeNum <= 0 || feeNum > 5000) {
    return { ok: false, error: 'Consultation fee must be greater than 0 and up to 5000.' }
  }
  if (!departmentId || typeof departmentId !== 'string') {
    return { ok: false, error: 'Please assign the doctor to a clinic department.' }
  }
  return { ok: true, error: null }
}
