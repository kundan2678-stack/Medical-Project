import mongoose from 'mongoose'
import {
  isValidStrictEmail,
  MAX_EMAIL_LENGTH,
  MAX_PERSON_NAME_LENGTH,
  MIN_PERSON_NAME_LENGTH,
  normalizePersonName,
  validatePersonName,
} from '../../src/utils/validation.js'

const userSchema = new mongoose.Schema(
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
        validator: (value) => validatePersonName(value).ok,
        message:
          'Name must be 2–60 characters using letters, spaces, ".", "\'", or "-" only.',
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
        message: 'Email must be a valid address (max 254 characters, no "..").',
      },
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      required: true,
      enum: ['PATIENT', 'DOCTOR', 'RECEPTIONIST', 'ADMIN'],
      uppercase: true,
      trim: true,
    },
    doctorId: { type: String, default: null, trim: true, index: true },
    isActive: { type: Boolean, default: true },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  {
    versionKey: false,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret._id
        delete ret.passwordHash
        return ret
      },
    },
    toObject: {
      transform: (_doc, ret) => {
        delete ret._id
        delete ret.passwordHash
        return ret
      },
    },
  }
)

export const User = mongoose.models.User || mongoose.model('User', userSchema)
