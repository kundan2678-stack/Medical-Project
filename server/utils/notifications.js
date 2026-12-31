import { Notification } from '../models/index.js'
import { stripMongoFields } from './httpErrors.js'
import { createEntityId } from './idGenerator.js'

/**
 * Persists a Notification document for registered patients with a `userId`.
 * Safely skips walk-in / unlinked patients and returns a warning rather than
 * failing the completed clinical action if notification persistence errors.
 */
export async function appendRegisteredNotification({
  patient,
  title,
  message,
  type = 'info',
  nowIso = new Date().toISOString(),
}) {
  if (!patient?.userId) {
    return { notification: null, warning: null }
  }

  try {
    const created = await Notification.create({
      id: createEntityId('notif'),
      userId: patient.userId,
      title,
      message,
      type,
      isRead: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    })
    return { notification: stripMongoFields(created), warning: null }
  } catch (err) {
    console.warn('[MediQueue Notification] Failed saving notification:', err.message)
    return {
      notification: null,
      warning: `Action completed, but notification could not be saved: ${err.message}`,
    }
  }
}
