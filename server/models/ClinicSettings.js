import mongoose from 'mongoose'
import {
  isValidClinicHelpline,
  isValidStrictEmail,
  MAX_EMAIL_LENGTH,
} from '../../src/utils/validation.js'

const clinicSettingsSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, default: 'default' },
    clinicName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
      default: 'MediQueue',
    },
    tagline: {
      type: String,
      trim: true,
      maxlength: 140,
      default: 'Smart Clinic Appointment & Queue Management',
    },
    supportEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: MAX_EMAIL_LENGTH,
      default: '',
      validate: {
        validator: (value) => !value || isValidStrictEmail(value),
        message: 'Support email must be a valid email address.',
      },
    },
    supportPhone: {
      type: String,
      trim: true,
      maxlength: 25,
      default: '',
      validate: {
        validator: (value) => isValidClinicHelpline(value),
        message:
          'Support phone must be 7–15 digits (optional leading +, spaces, or hyphens).',
      },
    },
    emergencyPhone: {
      type: String,
      trim: true,
      maxlength: 25,
      default: '',
      validate: {
        validator: (value) => isValidClinicHelpline(value),
        message:
          'Emergency phone must be 7–15 digits (optional leading +, spaces, or hyphens).',
      },
    },
    address: { type: String, trim: true, maxlength: 160, default: '' },
    city: { type: String, trim: true, maxlength: 80, default: '' },
    openingHours: { type: String, trim: true, maxlength: 100, default: '' },
    footerNote: { type: String, trim: true, maxlength: 200, default: '' },
    privacyPolicyText: { type: String, trim: true, maxlength: 5000, default: '' },
    termsText: { type: String, trim: true, maxlength: 5000, default: '' },
    updatedAt: { type: String, default: () => new Date().toISOString() },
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

export const ClinicSettings =
  mongoose.models.ClinicSettings || mongoose.model('ClinicSettings', clinicSettingsSchema)
