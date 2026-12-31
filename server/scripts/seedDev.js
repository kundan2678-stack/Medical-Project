import 'dotenv/config'
import { createSeedData } from '../../src/data/seedData.js'
import { connectDB, disconnectDB, runAtomicOperation } from '../config/db.js'
import {
  Appointment,
  Department,
  Doctor,
  Notification,
  Patient,
  QueueToken,
  User,
} from '../models/index.js'
import { ensureClinicSettings } from '../services/settingsService.js'
import { hashPassword, validatePasswordBytes } from '../utils/auth.js'

/**
 * Explicit development-only database seeder.
 * Hard-aborts in production or without `--confirm-dev-seed` and an explicit DEV_SEED_PASSWORD.
 */
async function run() {
  if (process.env.NODE_ENV === 'production') {
    console.error('[seed:dev] Aborted: development seeding is forbidden when NODE_ENV=production.')
    process.exit(1)
  }

  if (!process.argv.includes('--confirm-dev-seed')) {
    console.error(
      '[seed:dev] Aborted: pass --confirm-dev-seed explicitly to acknowledge wiping and seeding the development database.'
    )
    process.exit(1)
  }

  const devPassword = process.env.DEV_SEED_PASSWORD || ''
  const pwdCheck = validatePasswordBytes(devPassword)
  if (!pwdCheck.ok) {
    console.error(
      `[seed:dev] Aborted: set DEV_SEED_PASSWORD in your environment. ${pwdCheck.error}`
    )
    process.exit(1)
  }

  await connectDB()
  try {
    const rawSeed = createSeedData(new Date())
    const passwordHash = await hashPassword(devPassword)
    const schedulesByDoctor = new Map()
    for (const sched of rawSeed.schedules ?? []) {
      const list = schedulesByDoctor.get(sched.doctorId) ?? []
      list.push({ ...sched })
      schedulesByDoctor.set(sched.doctorId, list)
    }

    const users = rawSeed.users.map((u) => ({
      ...u,
      role: String(u.role).toUpperCase(),
      passwordHash,
      doctorId: u.doctorId ?? null,
      updatedAt: u.createdAt,
    }))
    const doctors = rawSeed.doctors.map((d) => ({
      ...d,
      schedules: schedulesByDoctor.get(d.id) ?? [],
    }))
    const notifications = rawSeed.notifications.map((n) => ({
      ...n,
      updatedAt: n.createdAt,
    }))

    await runAtomicOperation({
      label: 'seed:dev',
      execute: async (session) => {
        const opts = session ? { session } : {}
        await Notification.deleteMany({}, opts)
        await QueueToken.deleteMany({}, opts)
        await Appointment.deleteMany({}, opts)
        await Patient.deleteMany({}, opts)
        await Doctor.deleteMany({}, opts)
        await Department.deleteMany({}, opts)
        await User.deleteMany({}, opts)

        await Department.insertMany(rawSeed.departments, opts)
        await User.insertMany(users, opts)
        await Doctor.insertMany(doctors, opts)
        await Patient.insertMany(rawSeed.patients, opts)
        await Appointment.insertMany(rawSeed.appointments, opts)
        await QueueToken.insertMany(rawSeed.queueTokens, opts)
        await Notification.insertMany(notifications, opts)
      },
    })

    await ensureClinicSettings()
    console.info(
      `[seed:dev] Seeded ${users.length} users, ${doctors.length} doctors, ${rawSeed.appointments.length} appointments.`
    )
  } finally {
    await disconnectDB()
  }
}

run().catch((err) => {
  console.error('[seed:dev] Failed:', err.message)
  process.exit(1)
})
