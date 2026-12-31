import express from 'express'
import { Notification } from '../models/index.js'
import { AppError, asyncHandler, sendOk, stripMongoFields } from '../utils/httpErrors.js'

const router = express.Router()

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = {}
    if (req.query.userId) {
      filter.userId = String(req.query.userId).trim()
    }

    const notifications = await Notification.find(filter, { _id: 0 })
      .sort({ createdAt: -1, id: 1 })
      .lean()

    return sendOk(res, notifications)
  })
)

router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    const rawUserId = req.body?.userId ?? req.query.userId
    const userId = typeof rawUserId === 'string' ? rawUserId.trim() : ''
    const filter = userId ? { userId } : {}
    const nowIso = new Date().toISOString()

    const updateResult = await Notification.updateMany(
      { ...filter, isRead: false },
      { $set: { isRead: true, updatedAt: nowIso } }
    )

    const notifications = await Notification.find(filter, { _id: 0 })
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
    const nowIso = new Date().toISOString()

    const updated = await Notification.findOneAndUpdate(
      { id: notificationId },
      { $set: { isRead: true, updatedAt: nowIso } },
      { new: true }
    ).lean()

    if (!updated) {
      throw new AppError(404, 'Notification could not be found.', 'NOT_FOUND')
    }

    return sendOk(res, stripMongoFields(updated))
  })
)

export default router
