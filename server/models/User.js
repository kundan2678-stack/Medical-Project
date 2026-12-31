import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: {
      type: String,
      required: true,
      enum: ['patient', 'doctor', 'receptionist', 'admin'],
      lowercase: true,
      trim: true,
    },
    doctorId: { type: String, default: null, trim: true, index: true },
    isActive: { type: Boolean, default: true },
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

export const User = mongoose.models.User || mongoose.model('User', userSchema)
