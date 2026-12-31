import cors from 'cors'
import express from 'express'
import { errorHandler, notFoundMiddleware } from './middleware/errorHandler.js'
import analyticsRouter from './routes/analytics.js'
import appointmentsRouter from './routes/appointments.js'
import bootstrapRouter from './routes/bootstrap.js'
import departmentsRouter from './routes/departments.js'
import doctorsRouter from './routes/doctors.js'
import healthRouter from './routes/health.js'
import notificationsRouter from './routes/notifications.js'
import queueRouter from './routes/queue.js'

export function parseCorsOrigins(originConfig = process.env.CORS_ORIGIN) {
  const fallback = 'http://localhost:5173'
  const raw = typeof originConfig === 'string' && originConfig.trim() ? originConfig : fallback
  const list = raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  return list.length === 1 ? list[0] : list
}

export function createApp() {
  const app = express()

  app.use(
    cors({
      origin: parseCorsOrigins(),
      credentials: false,
    })
  )
  app.use(express.json({ limit: '1mb' }))

  app.use('/api/health', healthRouter)
  app.use('/api', bootstrapRouter)
  app.use('/api/analytics', analyticsRouter)
  app.use('/api/departments', departmentsRouter)
  app.use('/api/doctors', doctorsRouter)
  app.use('/api/appointments', appointmentsRouter)
  app.use('/api/queue', queueRouter)
  app.use('/api/notifications', notificationsRouter)

  app.use(notFoundMiddleware)
  app.use(errorHandler)

  return app
}
