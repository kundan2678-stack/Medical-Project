import mongoose from 'mongoose'
import { isValidDateIso, isValidTimeSlot } from '../../src/utils/validation.js'

const appointmentSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    patientId: { type: String, required: true, trim: true, index: true },
    doctorId: { type: String, required: true, trim: true, index: true },
    departmentId: { type: String, required: true, trim: true, index: true },
    date: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value) => isValidDateIso(value),
        message: 'Appointment date must be valid YYYY-MM-DD.',
      },
    },
    time: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value) => isValidTimeSlot(value),
        message: 'Appointment time must use valid HH:mm format.',
      },
    },
    isWalkIn: { type: Boolean, default: false },
    status: {
      type: String,
      required: true,
      enum: ['BOOKED', 'WAITING', 'CALLED', 'IN_CONSULTATION', 'COMPLETED', 'CANCELLED'],
      default: 'BOOKED',
    },
    tokenId: { type: String, default: null },
    createdAt: { type: String, default: () => new Date().toISOString() },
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

appointmentSchema.index({ doctorId: 1, date: 1, status: 1 })
appointmentSchema.index({ patientId: 1, date: 1, status: 1 })
appointmentSchema.index({ departmentId: 1, status: 1 })

export const Appointment =
  mongoose.models.Appointment || mongoose.model('Appointment', appointmentSchema)
