import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import { Notification } from '../models/index.js'
import { AppError, asyncHandler, sendOk, stripMongoFields } from '../utils/httpErrors.js'

const router = express.Router()

router.use(requireAuth)

router.get(
  '/',
  asyncHandler(async (req, res) => {
    if (req.query.userId && String(req.query.userId).trim() !== req.user.id) {
      throw new AppError(
        403,
        'You can only access your own in-app notifications.',
        'FORBIDDEN'
      )
    }

    const notifications = await Notification.find({ userId: req.user.id }, { _id: 0 })
      .sort({ createdAt: -1, id: 1 })
      .lean()

    return sendOk(res, notifications)
  })
)

router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    const requestedUserId = req.body?.userId ?? req.query.userId
    if (requestedUserId && String(requestedUserId).trim() !== req.user.id) {
      throw new AppError(
        403,
        'You can only mark your own notifications as read.',
        'FORBIDDEN'
      )
    }

    const nowIso = new Date().toISOString()
    const updateResult = await Notification.updateMany(
      { userId: req.user.id, isRead: false },
      { $set: { isRead: true, updatedAt: nowIso } }
    )

    const notifications = await Notification.find({ userId: req.user.id }, { _id: 0 })
      .sort({ createdAt: -1, id: 1 })
      .lean()

    return sendOk(res, notifications, 200, {
      modifiedCount: updateResult.modifiedCount ?? 0,
    })
  })
)

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const notificationId = req.params.id
    const existing = await Notification.findOne({ id: notificationId }, { _id: 0 }).lean()
    if (!existing) {
      throw new AppError(404, 'Notification could not be found.', 'NOT_FOUND')
    }
    if (existing.userId !== req.user.id) {
      throw new AppError(
        403,
        'You can only modify your own notifications.',
        'FORBIDDEN'
      )
    }

    const nowIso = new Date().toISOString()
    const updated = await Notification.findOneAndUpdate(
      { id: notificationId, userId: req.user.id },
      { $set: { isRead: true, updatedAt: nowIso } },
      { new: true }
    ).lean()

    return sendOk(res, stripMongoFields(updated))
  })
)

export default router
