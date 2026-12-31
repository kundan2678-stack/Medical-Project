import { isValid, parseISO } from 'date-fns'

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const TIME_SLOT_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/

export const MIN_PERSON_NAME_LENGTH = 2
export const MAX_PERSON_NAME_LENGTH = 60
export const PERSON_NAME_PATTERN = /^[A-Za-z][A-Za-z\s.'-]{1,59}$/

export const MAX_EMAIL_LENGTH = 254
export const STRICT_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/

export const MIN_PASSWORD_BYTES = 8
export const MAX_PASSWORD_BYTES = 72

export const MIN_PATIENT_AGE = 1
export const MAX_PATIENT_AGE = 120
export const STRICT_AGE_STRING_PATTERN = /^[1-9]\d{0,2}$/

export const INDIAN_MOBILE_PATTERN = /^[6-9]\d{9}$/
export const CLINIC_HELPLINE_PATTERN = /^\+?\d+(?:[\s-]\d+)*$/

export const VALID_GENDERS = ['Female', 'Male', 'Other']

export const MIN_EXPERIENCE_YEARS = 0
export const MAX_EXPERIENCE_YEARS = 70
export const MIN_CONSULTATION_FEE = 1
export const MAX_CONSULTATION_FEE = 5000
export const MIN_SLOT_DURATION = 5
export const MAX_SLOT_DURATION = 120
export const MAX_DAILY_SLOTS = 48

const DEPARTMENT_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9\s.'&/()-]{1,59}$/
const SPECIALTY_PATTERN = /^[A-Za-z][A-Za-z\s.'&/()-]{1,79}$/

function buildValidationResult(fieldErrors) {
  const keys = Object.keys(fieldErrors)
  if (keys.length === 0) {
    return { ok: true, error: null, fieldErrors: {} }
  }
  return {
    ok: false,
    error: fieldErrors[keys[0]],
    fieldErrors,
  }
}

export function normalizePersonName(value) {
  if (typeof value !== 'string') return ''
  return value.trim().replace(/\s+/g, ' ')
}

export function validatePersonName(value, label = 'Full name') {
  if (typeof value !== 'string') {
    return { ok: false, error: `${label} is required.` }
  }
  const normalized = normalizePersonName(value)
  if (
    normalized.length < MIN_PERSON_NAME_LENGTH ||
    normalized.length > MAX_PERSON_NAME_LENGTH
  ) {
    return {
      ok: false,
      error: `${label} must be between ${MIN_PERSON_NAME_LENGTH} and ${MAX_PERSON_NAME_LENGTH} characters.`,
    }
  }
  if (!PERSON_NAME_PATTERN.test(normalized)) {
    return {
      ok: false,
      error: `${label} may only contain letters, spaces, ".", "'", or "-" (no digits or symbols).`,
    }
  }
  return { ok: true, error: null }
}

export function normalizeEmail(value) {
  if (typeof value !== 'string') return ''
  return value.trim().toLowerCase()
}

export function isValidStrictEmail(value) {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > MAX_EMAIL_LENGTH) return false
  if (trimmed.includes('..')) return false
  if (!STRICT_EMAIL_PATTERN.test(trimmed)) return false
  const [localPart, domainPart] = trimmed.split('@')
  if (
    !localPart ||
    !domainPart ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    domainPart.startsWith('.')
  ) {
    return false
  }
  return true
}

export function getUtf8ByteLength(value) {
  if (typeof value !== 'string') return 0
  return new TextEncoder().encode(value).length
}

export function evaluatePasswordRules(password) {
  const isString = typeof password === 'string'
  const byteLength = isString ? getUtf8ByteLength(password) : 0
  return {
    isString,
    byteLength,
    minBytes: byteLength >= MIN_PASSWORD_BYTES,
    maxBytes: isString && byteLength <= MAX_PASSWORD_BYTES,
    noWhitespace: isString && password.length > 0 && !/\s/.test(password),
    hasUpper: isString && /[A-Z]/.test(password),
    hasLower: isString && /[a-z]/.test(password),
    hasDigit: isString && /\d/.test(password),
    hasSpecial: isString && /[^A-Za-z0-9\s]/.test(password),
  }
}

export function parseStrictInteger(value, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= min && value <= max ? value : null
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null
    const pattern = min >= 1 ? /^[1-9]\d*$/ : /^(0|[1-9]\d*)$/
    if (!pattern.test(trimmed)) {
      return null
    }
    const parsed = Number(trimmed)
    return Number.isSafeInteger(parsed) && parsed >= min && parsed <= max ? parsed : null
  }
  return null
}

export function parseValidPatientAge(age) {
  return parseStrictInteger(age, { min: MIN_PATIENT_AGE, max: MAX_PATIENT_AGE })
}

export function isValidPatientAge(age) {
  return parseValidPatientAge(age) !== null
}

export function isValidIndianMobile(phone) {
  if (typeof phone !== 'string') return false
  return INDIAN_MOBILE_PATTERN.test(phone.trim())
}

export function isValidClinicHelpline(phone) {
  if (typeof phone !== 'string') return false
  const trimmed = phone.trim()
  if (!trimmed) return true
  if (!CLINIC_HELPLINE_PATTERN.test(trimmed)) return false
  const digits = trimmed.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}

export function isValidGender(gender) {
  return typeof gender === 'string' && VALID_GENDERS.includes(gender)
}

export function isValidDepartmentName(name) {
  if (typeof name !== 'string') return false
  const normalized = normalizePersonName(name)
  return (
    normalized.length >= 2 &&
    normalized.length <= 60 &&
    DEPARTMENT_NAME_PATTERN.test(normalized)
  )
}

export function isValidSpecialty(specialty) {
  if (typeof specialty !== 'string') return false
  const normalized = normalizePersonName(specialty)
  return (
    normalized.length >= 2 &&
    normalized.length <= 80 &&
    SPECIALTY_PATTERN.test(normalized)
  )
}

export function isValidProfileImageUrl(url) {
  if (url === undefined || url === null || url === '') return true
  if (typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!trimmed) return true
  if (trimmed.length > 500 || /\s/.test(trimmed)) return false
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//')
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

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
  const fieldErrors = {}
  if (!patientId || typeof patientId !== 'string') {
    fieldErrors.patientId = 'A valid patient profile is required to book.'
  }
  if (!doctorId || typeof doctorId !== 'string') {
    fieldErrors.doctorId = 'Please select a doctor.'
  }
  if (!isValidDateIso(date)) {
    fieldErrors.date = 'Please choose a valid appointment date.'
  }
  if (!isValidTimeSlot(time)) {
    fieldErrors.time = 'Please choose a valid appointment time slot.'
  }
  return buildValidationResult(fieldErrors)
}

export function validateRescheduleInput({ appointmentId, date, time }) {
  const fieldErrors = {}
  if (!appointmentId || typeof appointmentId !== 'string') {
    fieldErrors.appointmentId = 'Appointment reference is missing.'
  }
  if (!isValidDateIso(date)) {
    fieldErrors.date = 'Please choose a valid appointment date.'
  }
  if (!isValidTimeSlot(time)) {
    fieldErrors.time = 'Please choose a valid appointment time slot.'
  }
  return buildValidationResult(fieldErrors)
}

export function validateWalkInInput({ name, age, phone, gender, doctorId }) {
  const fieldErrors = {}
  const nameCheck = validatePersonName(name, 'Patient full name')
  if (!nameCheck.ok) {
    fieldErrors.name = nameCheck.error
  }
  if (!isValidPatientAge(age)) {
    fieldErrors.age = 'Please enter a valid whole-number age between 1 and 120.'
  }
  if (!isValidIndianMobile(phone)) {
    fieldErrors.phone =
      'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.'
  }
  if (!isValidGender(gender)) {
    fieldErrors.gender = 'Please select a gender option.'
  }
  if (!doctorId || typeof doctorId !== 'string' || !doctorId.trim()) {
    fieldErrors.doctorId = 'Please select an available doctor for the walk-in visit.'
  }
  return buildValidationResult(fieldErrors)
}

export function validateScheduleSlotsInput({
  doctorId,
  date,
  availableSlots,
  startTime,
  endTime,
  slotDuration,
}) {
  const fieldErrors = {}
  if (!doctorId || typeof doctorId !== 'string' || !doctorId.trim()) {
    fieldErrors.doctorId = 'Doctor reference is missing.'
  }
  if (!isValidDateIso(date)) {
    fieldErrors.date = 'Please select a valid YYYY-MM-DD schedule date.'
  }
  if (!Array.isArray(availableSlots)) {
    fieldErrors.availableSlots = 'Available slots must be a list.'
  } else if (availableSlots.length > MAX_DAILY_SLOTS) {
    fieldErrors.availableSlots = `No more than ${MAX_DAILY_SLOTS} slots may be configured per day.`
  } else {
    for (const slot of availableSlots) {
      if (!isValidTimeSlot(slot)) {
        fieldErrors.availableSlots = `Invalid time slot "${slot}".`
        break
      }
    }
  }
  if (startTime !== undefined && !isValidTimeSlot(startTime)) {
    fieldErrors.startTime = 'Start time must use valid HH:mm format.'
  }
  if (endTime !== undefined && !isValidTimeSlot(endTime)) {
    fieldErrors.endTime = 'End time must use valid HH:mm format.'
  }
  if (
    startTime !== undefined &&
    endTime !== undefined &&
    isValidTimeSlot(startTime) &&
    isValidTimeSlot(endTime) &&
    startTime > endTime
  ) {
    fieldErrors.endTime = 'End time cannot be earlier than start time.'
  }
  if (
    slotDuration !== undefined &&
    parseStrictInteger(slotDuration, { min: MIN_SLOT_DURATION, max: MAX_SLOT_DURATION }) === null
  ) {
    fieldErrors.slotDuration = `Slot duration must be a whole number between ${MIN_SLOT_DURATION} and ${MAX_SLOT_DURATION} minutes.`
  }
  return buildValidationResult(fieldErrors)
}

export function validateDepartmentInput({ name, description, isActive }) {
  const fieldErrors = {}
  if (!isValidDepartmentName(name)) {
    fieldErrors.name =
      'Department name must be 2–60 characters starting with a letter (letters, digits, spaces, ".", "&", "/", "-", "(", ")").'
  }
  if (typeof description !== 'string' || description.trim().length < 4) {
    fieldErrors.description = 'Department description must be at least 4 characters.'
  } else if (description.trim().length > 300) {
    fieldErrors.description = 'Department description must not exceed 300 characters.'
  }
  if (isActive !== undefined && typeof isActive !== 'boolean') {
    fieldErrors.isActive = 'Department active flag must be a boolean.'
  }
  return buildValidationResult(fieldErrors)
}

export function validateDoctorInput({
  name,
  email,
  specialty,
  experience,
  consultationFee,
  departmentId,
  available,
  profileImage,
}) {
  const fieldErrors = {}
  const nameCheck = validatePersonName(name, 'Doctor name')
  if (!nameCheck.ok) {
    fieldErrors.name = nameCheck.error
  }
  if (!isValidStrictEmail(email)) {
    fieldErrors.email = 'Please enter a valid email address (max 254 characters, no "..").'
  }
  if (!isValidSpecialty(specialty)) {
    fieldErrors.specialty =
      'Please specify a valid medical specialty (2–80 characters, starting with a letter).'
  }
  if (
    parseStrictInteger(experience, {
      min: MIN_EXPERIENCE_YEARS,
      max: MAX_EXPERIENCE_YEARS,
    }) === null
  ) {
    fieldErrors.experience = `Experience must be a whole number between ${MIN_EXPERIENCE_YEARS} and ${MAX_EXPERIENCE_YEARS} years.`
  }
  if (
    parseStrictInteger(consultationFee, {
      min: MIN_CONSULTATION_FEE,
      max: MAX_CONSULTATION_FEE,
    }) === null
  ) {
    fieldErrors.consultationFee = `Consultation fee must be a whole number between ${MIN_CONSULTATION_FEE} and ${MAX_CONSULTATION_FEE}.`
  }
  if (!departmentId || typeof departmentId !== 'string' || !departmentId.trim()) {
    fieldErrors.departmentId = 'Please assign the doctor to a clinic department.'
  }
  if (available !== undefined && typeof available !== 'boolean') {
    fieldErrors.available = 'Availability status must be true or false.'
  }
  if (profileImage !== undefined && !isValidProfileImageUrl(profileImage)) {
    fieldErrors.profileImage = 'Profile image must be a valid http(s) URL or relative path.'
  }
  return buildValidationResult(fieldErrors)
}

export function validatePasswordStrength(password) {
  const rules = evaluatePasswordRules(password)
  if (!rules.isString || password.length === 0) {
    return { ok: false, error: 'Password is required.' }
  }
  if (!rules.minBytes) {
    return { ok: false, error: 'Password must be at least 8 characters.' }
  }
  if (!rules.maxBytes) {
    return { ok: false, error: 'Password is too long.' }
  }
  if (!rules.noWhitespace) {
    return { ok: false, error: 'Password must not contain spaces or whitespace.' }
  }
  if (!rules.hasUpper || !rules.hasLower || !rules.hasDigit || !rules.hasSpecial) {
    return {
      ok: false,
      error:
        'Password must include at least 1 uppercase letter, 1 lowercase letter, 1 digit, and 1 special character.',
    }
  }
  return { ok: true, error: null }
}

export function validateLoginInput({ email, password }) {
  const fieldErrors = {}
  if (!isValidStrictEmail(email)) {
    fieldErrors.email = 'Please enter a valid email address.'
  }
  if (typeof password !== 'string' || password.length === 0) {
    fieldErrors.password = 'Please enter your password.'
  }
  return buildValidationResult(fieldErrors)
}

export function validatePatientRegistrationInput({
  name,
  email,
  password,
  age,
  phone,
  gender,
}) {
  const fieldErrors = {}
  const nameCheck = validatePersonName(name, 'Full name')
  if (!nameCheck.ok) {
    fieldErrors.name = nameCheck.error
  }
  if (!isValidStrictEmail(email)) {
    fieldErrors.email = 'Please enter a valid email address (max 254 characters, no "..").'
  }
  const pwdCheck = validatePasswordStrength(password)
  if (!pwdCheck.ok) {
    fieldErrors.password = pwdCheck.error
  }
  if (!isValidPatientAge(age)) {
    fieldErrors.age = 'Please enter a valid whole-number age between 1 and 120.'
  }
  if (!isValidIndianMobile(phone)) {
    fieldErrors.phone =
      'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.'
  }
  if (!isValidGender(gender)) {
    fieldErrors.gender = 'Please select a gender option.'
  }
  return buildValidationResult(fieldErrors)
}

export function validateStaffUserInput({ name, email, password, role }) {
  const fieldErrors = {}
  const nameCheck = validatePersonName(name, 'Staff name')
  if (!nameCheck.ok) {
    fieldErrors.name = nameCheck.error
  }
  if (!isValidStrictEmail(email)) {
    fieldErrors.email = 'Please enter a valid email address (max 254 characters, no "..").'
  }
  const pwdCheck = validatePasswordStrength(password)
  if (!pwdCheck.ok) {
    fieldErrors.password = pwdCheck.error
  }
  const normalizedRole = typeof role === 'string' ? role.trim().toUpperCase() : ''
  if (!['DOCTOR', 'RECEPTIONIST', 'ADMIN'].includes(normalizedRole)) {
    fieldErrors.role = 'Staff role must be Doctor, Receptionist, or Administrator.'
  }
  return buildValidationResult(fieldErrors)
}

export function validateClinicSettingsInput({
  clinicName,
  tagline = '',
  supportEmail = '',
  supportPhone = '',
  emergencyPhone = '',
  address = '',
  city = '',
  openingHours = '',
  footerNote = '',
  privacyPolicyText = '',
  termsText = '',
}) {
  const fieldErrors = {}
  const stringFieldLimits = [
    { key: 'tagline', label: 'Tagline', value: tagline, max: 140 },
    { key: 'address', label: 'Street address', value: address, max: 160 },
    { key: 'city', label: 'City / region', value: city, max: 80 },
    { key: 'openingHours', label: 'Opening hours', value: openingHours, max: 100 },
    { key: 'footerNote', label: 'Footer note', value: footerNote, max: 200 },
    {
      key: 'privacyPolicyText',
      label: 'Privacy policy text',
      value: privacyPolicyText,
      max: 5000,
    },
    { key: 'termsText', label: 'Terms of use text', value: termsText, max: 5000 },
  ]

  if (typeof clinicName !== 'string' || clinicName.trim().length < 2) {
    fieldErrors.clinicName = 'Clinic name must be at least 2 characters.'
  } else if (clinicName.trim().length > 80) {
    fieldErrors.clinicName = 'Clinic name must not exceed 80 characters.'
  }

  for (const item of stringFieldLimits) {
    if (typeof item.value !== 'string') {
      fieldErrors[item.key] = `${item.label} must be text.`
    } else if (item.value.trim().length > item.max) {
      fieldErrors[item.key] = `${item.label} must not exceed ${item.max} characters.`
    }
  }

  if (typeof supportEmail !== 'string') {
    fieldErrors.supportEmail = 'Support email must be text.'
  } else if (supportEmail.trim() !== '' && !isValidStrictEmail(supportEmail)) {
    fieldErrors.supportEmail =
      'Support email must be a valid email address (max 254 characters, no "..").'
  }

  if (typeof supportPhone !== 'string') {
    fieldErrors.supportPhone = 'Support phone must be text.'
  } else if (supportPhone.trim() !== '' && !isValidClinicHelpline(supportPhone)) {
    fieldErrors.supportPhone =
      'Support phone must be 7–15 digits (optional leading +, spaces, or hyphens).'
  }

  if (typeof emergencyPhone !== 'string') {
    fieldErrors.emergencyPhone = 'Emergency phone must be text.'
  } else if (emergencyPhone.trim() !== '' && !isValidClinicHelpline(emergencyPhone)) {
    fieldErrors.emergencyPhone =
      'Emergency phone must be 7–15 digits (optional leading +, spaces, or hyphens).'
  }

  return buildValidationResult(fieldErrors)
}
