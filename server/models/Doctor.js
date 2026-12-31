import mongoose from 'mongoose'
import {
  isValidDateIso,
  isValidProfileImageUrl,
  isValidSpecialty,
  isValidStrictEmail,
  isValidTimeSlot,
  MAX_CONSULTATION_FEE,
  MAX_DAILY_SLOTS,
  MAX_EMAIL_LENGTH,
  MAX_EXPERIENCE_YEARS,
  MAX_PERSON_NAME_LENGTH,
  MAX_SLOT_DURATION,
  MIN_CONSULTATION_FEE,
  MIN_EXPERIENCE_YEARS,
  MIN_PERSON_NAME_LENGTH,
  MIN_SLOT_DURATION,
  normalizePersonName,
  validatePersonName,
} from '../../src/utils/validation.js'

const doctorScheduleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    doctorId: { type: String, required: true, trim: true },
    date: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value) => isValidDateIso(value),
        message: 'Schedule date must be valid YYYY-MM-DD.',
      },
    },
    startTime: {
      type: String,
      default: '09:00',
      trim: true,
      validate: {
        validator: (value) => isValidTimeSlot(value),
        message: 'Start time must use valid HH:mm format.',
      },
    },
    endTime: {
      type: String,
      default: '17:00',
      trim: true,
      validate: {
        validator: (value) => isValidTimeSlot(value),
        message: 'End time must use valid HH:mm format.',
      },
    },
    slotDuration: {
      type: Number,
      default: 30,
      min: MIN_SLOT_DURATION,
      max: MAX_SLOT_DURATION,
      validate: {
        validator: (value) =>
          Number.isInteger(value) &&
          value >= MIN_SLOT_DURATION &&
          value <= MAX_SLOT_DURATION,
        message: `Slot duration must be a whole number between ${MIN_SLOT_DURATION} and ${MAX_SLOT_DURATION} minutes.`,
      },
    },
    availableSlots: {
      type: [String],
      default: [],
      validate: {
        validator: (slots) =>
          Array.isArray(slots) &&
          slots.length <= MAX_DAILY_SLOTS &&
          slots.every((slot) => isValidTimeSlot(slot)),
        message: `Available slots must contain up to ${MAX_DAILY_SLOTS} valid HH:mm times.`,
      },
    },
  },
  { _id: false }
)

const doctorSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: MIN_PERSON_NAME_LENGTH,
      maxlength: MAX_PERSON_NAME_LENGTH,
      set: (value) => (typeof value === 'string' ? normalizePersonName(value) : value),
      validate: {
        validator: (value) => validatePersonName(value, 'Doctor name').ok,
        message:
          'Doctor name must be 2–60 characters using letters, spaces, ".", "\'", or "-" only.',
      },
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: MAX_EMAIL_LENGTH,
      validate: {
        validator: (value) => isValidStrictEmail(value),
        message: 'Doctor email must be a valid email address (max 254 chars, no "..").',
      },
    },
    specialty: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
      set: (value) => (typeof value === 'string' ? normalizePersonName(value) : value),
      validate: {
        validator: (value) => isValidSpecialty(value),
        message: 'Specialty must be 2–80 characters starting with a letter.',
      },
    },
    experience: {
      type: Number,
      required: true,
      min: MIN_EXPERIENCE_YEARS,
      max: MAX_EXPERIENCE_YEARS,
      validate: {
        validator: (value) =>
          Number.isInteger(value) &&
          value >= MIN_EXPERIENCE_YEARS &&
          value <= MAX_EXPERIENCE_YEARS,
        message: `Experience must be a whole number between ${MIN_EXPERIENCE_YEARS} and ${MAX_EXPERIENCE_YEARS} years.`,
      },
    },
    consultationFee: {
      type: Number,
      required: true,
      min: MIN_CONSULTATION_FEE,
      max: MAX_CONSULTATION_FEE,
      validate: {
        validator: (value) =>
          Number.isInteger(value) &&
          value >= MIN_CONSULTATION_FEE &&
          value <= MAX_CONSULTATION_FEE,
        message: `Consultation fee must be a whole number between ${MIN_CONSULTATION_FEE} and ${MAX_CONSULTATION_FEE}.`,
      },
    },
    available: { type: Boolean, default: true, index: true },
    departmentId: { type: String, required: true, trim: true, index: true },
    profileImage: {
      type: String,
      default: '',
      trim: true,
      validate: {
        validator: (value) => isValidProfileImageUrl(value),
        message: 'Profile image must be a valid http(s) URL or relative path.',
      },
    },
    schedules: { type: [doctorScheduleSchema], default: [] },
    createdAt: { type: String, default: () => new Date().toISOString() },
  },
  {
    versionKey: false,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret._id
        return ret
      },
    },
  }
)

doctorSchema.index({ departmentId: 1, available: 1 })

export const Doctor = mongoose.models.Doctor || mongoose.model('Doctor', doctorSchema)
