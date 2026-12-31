import 'dotenv/config'
import { createApp } from './app.js'
import { connectDB, disconnectDB } from './config/db.js'
import { validateServerEnv } from './config/env.js'
import { ensureClinicSettings } from './services/settingsService.js'

const PORT = Number(process.env.PORT) || 5000

async function startServer() {
  validateServerEnv()
  await connectDB()
  await ensureClinicSettings()

  const app = createApp()
  const server = app.listen(PORT, () => {
    console.info(`[MediQueue API] Server listening on http://localhost:${PORT}`)
  })

  const shutdown = async (signal) => {
    console.info(`[MediQueue API] ${signal} received; shutting down cleanly...`)
    server.close(async () => {
      await disconnectDB()
      process.exit(0)
    })
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

startServer().catch((err) => {
  console.error('[MediQueue API] Failed to start server:', err)
  process.exit(1)
})
