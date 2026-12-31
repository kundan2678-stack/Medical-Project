import mongoose from 'mongoose'
import { isValidDateIso } from '../../src/utils/validation.js'

const queueTokenSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    appointmentId: { type: String, required: true, trim: true, index: true },
    doctorId: { type: String, required: true, trim: true },
    patientId: { type: String, required: true, trim: true },
    tokenNumber: { type: String, required: true, trim: true },
    queueDate: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value) => isValidDateIso(value),
        message: 'Queue date must be valid YYYY-MM-DD.',
      },
    },
    status: {
      type: String,
      required: true,
      enum: ['WAITING', 'CALLED', 'IN_CONSULTATION', 'COMPLETED', 'CANCELLED'],
      default: 'WAITING',
    },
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

queueTokenSchema.index({ doctorId: 1, queueDate: 1, status: 1 })
queueTokenSchema.index(
  { doctorId: 1, queueDate: 1, tokenNumber: 1 },
  { unique: true }
)

export const QueueToken =
  mongoose.models.QueueToken || mongoose.model('QueueToken', queueTokenSchema)
