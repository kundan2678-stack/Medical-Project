import cors from 'cors'
import express from 'express'
import { parseCorsOrigins } from './config/env.js'
import { errorHandler, notFoundMiddleware } from './middleware/errorHandler.js'
import adminUsersRouter from './routes/adminUsers.js'
import analyticsRouter from './routes/analytics.js'
import appointmentsRouter from './routes/appointments.js'
import authRouter from './routes/auth.js'
import bootstrapRouter from './routes/bootstrap.js'
import departmentsRouter from './routes/departments.js'
import doctorsRouter from './routes/doctors.js'
import healthRouter from './routes/health.js'
import notificationsRouter from './routes/notifications.js'
import queueRouter from './routes/queue.js'
import settingsRouter from './routes/settingsRoutes.js'

export { parseCorsOrigins }

export function createApp() {
  const app = express()
  app.set('trust proxy', 1)

  app.use(
    cors({
      origin: parseCorsOrigins(),
      credentials: false,
    })
  )
  app.use(express.json({ limit: '1mb' }))

  app.use('/api/health', healthRouter)
  app.use('/api/auth', authRouter)
  app.use('/api/settings', settingsRouter)
  app.use('/api/admin/users', adminUsersRouter)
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
