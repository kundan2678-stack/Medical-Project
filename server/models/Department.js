import mongoose from 'mongoose'

const departmentSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true, index: true },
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

departmentSchema.index(
  { name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
)

export const Department =
  mongoose.models.Department || mongoose.model('Department', departmentSchema)
