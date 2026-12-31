import mongoose from 'mongoose'
import { isValidDepartmentName, normalizePersonName } from '../../src/utils/validation.js'

const departmentSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
      set: (value) => (typeof value === 'string' ? normalizePersonName(value) : value),
      validate: {
        validator: (value) => isValidDepartmentName(value),
        message: 'Department name must be 2–60 valid characters starting with a letter.',
      },
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 4,
      maxlength: 300,
    },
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
