import 'dotenv/config'
import { createApp } from './app.js'
import { connectDB, disconnectDB } from './config/db.js'
import { seedIfEmpty } from './seed/seedDatabase.js'

const PORT = Number(process.env.PORT) || 5000

async function startServer() {
  await connectDB()
  await seedIfEmpty()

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
