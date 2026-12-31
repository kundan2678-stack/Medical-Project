import mongoose from 'mongoose'

const patientSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    userId: { type: String, default: '', trim: true, index: true },
    name: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 1, max: 120 },
    phone: { type: String, default: '', trim: true },
    gender: { type: String, required: true, enum: ['Female', 'Male', 'Other'] },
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
