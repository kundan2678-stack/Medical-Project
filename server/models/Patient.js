import mongoose from 'mongoose'
import {
  isValidIndianMobile,
  isValidPatientAge,
  MAX_PERSON_NAME_LENGTH,
  MIN_PERSON_NAME_LENGTH,
  normalizePersonName,
  VALID_GENDERS,
  validatePersonName,
} from '../../src/utils/validation.js'

const patientSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    userId: { type: String, default: '', trim: true, index: true },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: MIN_PERSON_NAME_LENGTH,
      maxlength: MAX_PERSON_NAME_LENGTH,
      set: (value) => (typeof value === 'string' ? normalizePersonName(value) : value),
      validate: {
        validator: (value) => validatePersonName(value, 'Patient full name').ok,
        message:
          'Patient full name must be 2–60 characters using letters, spaces, ".", "\'", or "-" only.',
      },
    },
    age: {
      type: Number,
      required: true,
      min: 1,
      max: 120,
      validate: {
        validator: (value) => isValidPatientAge(value),
        message: 'Patient age must be a whole number between 1 and 120.',
      },
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value) => isValidIndianMobile(value),
        message:
          'Phone number must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
      },
    },
    gender: { type: String, required: true, enum: VALID_GENDERS },
    isWalkIn: { type: Boolean, default: false, index: true },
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

export const Patient = mongoose.models.Patient || mongoose.model('Patient', patientSchema)
