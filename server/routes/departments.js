import express from 'express'
import {
  normalizePersonName,
  validateDepartmentInput,
} from '../../src/utils/validation.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { Appointment, Department, Doctor } from '../models/index.js'
import {
  AppError,
  asyncHandler,
  escapeRegex,
  sendOk,
  stripMongoFields,
} from '../utils/httpErrors.js'
import { createEntityId } from '../utils/idGenerator.js'

const router = express.Router()

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const departments = await Department.find({}, { _id: 0 })
      .sort({ name: 1, id: 1 })
      .lean()
    return sendOk(res, departments)
  })
)

router.post(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const { name, description, isActive = true } = req.body ?? {}
    const validation = validateDepartmentInput({ name, description, isActive })
    if (!validation.ok) {
      throw new AppError(
        400,
        validation.error,
        'VALIDATION_ERROR',
        validation.fieldErrors
      )
    }

    const trimmedName = normalizePersonName(name)
    const duplicate = await Department.findOne({
      name: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i'),
    }).lean()
    if (duplicate) {
      throw new AppError(
        409,
        `A department named "${trimmedName}" already exists.`,
        'DUPLICATE_DEPARTMENT'
      )
    }

    const created = await Department.create({
      id: createEntityId('dept'),
      name: trimmedName,
      description: description.trim(),
      isActive,
    })

    return sendOk(res, stripMongoFields(created), 201, { warning: null })
  })
)

router.patch(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const departmentId = req.params.id
    const existing = await Department.findOne({ id: departmentId }).lean()
    if (!existing) {
      throw new AppError(404, 'Department could not be found.', 'NOT_FOUND')
    }

    const body = req.body ?? {}
    const nextName = body.name === undefined ? existing.name : body.name
    const nextDescription =
      body.description === undefined ? existing.description : body.description
    const nextIsActive = body.isActive === undefined ? existing.isActive : body.isActive

    const validation = validateDepartmentInput({
      name: nextName,
      description: nextDescription,
      isActive: nextIsActive,
    })
    if (!validation.ok) {
      throw new AppError(
        400,
        validation.error,
        'VALIDATION_ERROR',
        validation.fieldErrors
      )
    }

    const trimmedName = normalizePersonName(nextName)
    const duplicate = await Department.findOne({
      id: { $ne: departmentId },
      name: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i'),
    }).lean()
    if (duplicate) {
      throw new AppError(
        409,
        `Another department named "${trimmedName}" already exists.`,
        'DUPLICATE_DEPARTMENT'
      )
    }

    const updated = await Department.findOneAndUpdate(
      { id: departmentId },
      {
        $set: {
          name: trimmedName,
          description: nextDescription.trim(),
          isActive: nextIsActive,
        },
      },
      { new: true }
    ).lean()

    const assignedDoctorCount = await Doctor.countDocuments({
      departmentId: departmentId,
    })
    const warning =
      !nextIsActive && assignedDoctorCount > 0
        ? `${updated.name} marked inactive, while ${assignedDoctorCount} assigned doctor(s) remain linked.`
        : null

    return sendOk(res, stripMongoFields(updated), 200, { warning })
  })
)

router.delete(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const departmentId = req.params.id
    const existing = await Department.findOne({ id: departmentId }, { _id: 0 }).lean()
    if (!existing) {
      throw new AppError(404, 'Department could not be found.', 'NOT_FOUND')
    }

    const assignedDoctorCount = await Doctor.countDocuments({
      departmentId: departmentId,
    })
    if (assignedDoctorCount > 0) {
      throw new AppError(
        409,
        `Cannot delete "${existing.name}" because ${assignedDoctorCount} doctor(s) are assigned to it. Reassign those doctors first.`,
        'DEPARTMENT_IN_USE'
      )
    }

    const linkedAppointmentCount = await Appointment.countDocuments({
      departmentId: departmentId,
    })
    if (linkedAppointmentCount > 0) {
      throw new AppError(
        409,
        `Cannot delete "${existing.name}" because ${linkedAppointmentCount} appointment record(s) reference it. Mark it inactive instead.`,
        'DEPARTMENT_IN_USE'
      )
    }

    await Department.deleteOne({ id: departmentId })
    return sendOk(res, existing, 200, { warning: null })
  })
)

export default router
