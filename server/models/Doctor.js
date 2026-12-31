import mongoose from 'mongoose'

const doctorScheduleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    doctorId: { type: String, required: true, trim: true },
    date: { type: String, required: true, trim: true },
    startTime: { type: String, default: '09:00', trim: true },
    endTime: { type: String, default: '17:00', trim: true },
    slotDuration: { type: Number, default: 30 },
    availableSlots: { type: [String], default: [] },
  },
  { _id: false }
)

const doctorSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    specialty: { type: String, required: true, trim: true },
    experience: { type: Number, required: true, min: 0, max: 70 },
    consultationFee: { type: Number, required: true, min: 0.01, max: 5000 },
    available: { type: Boolean, default: true, index: true },
    departmentId: { type: String, required: true, trim: true, index: true },
    profileImage: { type: String, default: '' },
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
