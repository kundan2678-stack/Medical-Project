import { createSeedData } from '../../src/data/seedData.js'
import { parseTokenSequence } from '../../src/utils/queueRules.js'
import { runAtomicOperation } from '../config/db.js'
import {
  Appointment,
  Department,
  Doctor,
  Notification,
  Patient,
  QueueToken,
  User,
} from '../models/index.js'

/**
 * Converts `createSeedData()` into the 7 MongoDB collection payloads, embedding
 * per-date clinic schedule/leave records on each Doctor document.
 */
export function buildSeedDocuments(referenceDate = new Date()) {
  const seed = createSeedData(referenceDate)
  const schedulesByDoctor = new Map()
  for (const schedule of seed.schedules ?? []) {
    const list = schedulesByDoctor.get(schedule.doctorId) ?? []
    list.push({ ...schedule })
    schedulesByDoctor.set(schedule.doctorId, list)
  }

  return {
    users: seed.users.map((user) => ({
      ...user,
      doctorId: user.doctorId ?? null,
    })),
    departments: seed.departments.map((dept) => ({ ...dept })),
    doctors: seed.doctors.map((doctor) => ({
      ...doctor,
      schedules: (schedulesByDoctor.get(doctor.id) ?? []).sort((a, b) =>
        a.date.localeCompare(b.date)
      ),
    })),
    patients: seed.patients.map((patient) => ({
      ...patient,
      isWalkIn: Boolean(patient.isWalkIn),
    })),
    appointments: seed.appointments.map((appt) => ({
      ...appt,
      isWalkIn: Boolean(appt.isWalkIn),
    })),
    queueTokens: seed.queueTokens.map((token) => ({ ...token })),
    notifications: seed.notifications.map((notif) => ({
      ...notif,
      updatedAt: notif.updatedAt ?? notif.createdAt,
    })),
  }
}

async function insertSeedSnapshot(snapshot, session = null) {
  const opts = session ? { session } : {}
  const steps = [
    ['departments', Department, snapshot.departments],
    ['users', User, snapshot.users],
    ['doctors', Doctor, snapshot.doctors],
    ['patients', Patient, snapshot.patients],
    ['appointments', Appointment, snapshot.appointments],
    ['queueTokens', QueueToken, snapshot.queueTokens],
    ['notifications', Notification, snapshot.notifications],
  ]

  for (const [label, Model, docs] of steps) {
    if (!docs.length) continue
    try {
      await Model.insertMany(docs, { ...opts, ordered: true })
    } catch (err) {
      const wrapped = new Error(`Failed inserting ${label} seed documents: ${err.message}`)
      wrapped.cause = err
      wrapped.step = label
      throw wrapped
    }
  }
}

async function clearAllCollections(session = null) {
  const opts = session ? { session } : {}
  const collections = [
    ['notifications', Notification],
    ['queueTokens', QueueToken],
    ['appointments', Appointment],
    ['patients', Patient],
    ['doctors', Doctor],
    ['departments', Department],
    ['users', User],
  ]

  for (const [label, Model] of collections) {
    try {
      await Model.deleteMany({}, opts)
    } catch (err) {
      const wrapped = new Error(`Failed clearing ${label} collection: ${err.message}`)
      wrapped.cause = err
      wrapped.step = label
      throw wrapped
    }
  }
}

/**
 * Fetches all 7 MediQueue collections with consistent deterministic sorting.
 */
export async function fetchBootstrapSnapshot() {
  const [users, departments, doctors, patients, appointments, rawTokens, notifications] =
    await Promise.all([
      User.find({}, { _id: 0 }).sort({ id: 1 }).lean(),
      Department.find({}, { _id: 0 }).sort({ name: 1, id: 1 }).lean(),
      Doctor.find({}, { _id: 0 }).sort({ name: 1, id: 1 }).lean(),
      Patient.find({}, { _id: 0 }).sort({ createdAt: 1, id: 1 }).lean(),
      Appointment.find({}, { _id: 0 }).sort({ date: -1, time: 1, id: 1 }).lean(),
      QueueToken.find({}, { _id: 0 }).sort({ queueDate: -1 }).lean(),
      Notification.find({}, { _id: 0 }).sort({ createdAt: -1, id: 1 }).lean(),
    ])

  const normalizedDoctors = doctors.map((doc) => ({
    ...doc,
    schedules: [...(doc.schedules ?? [])].sort((a, b) => a.date.localeCompare(b.date)),
  }))

  const queueTokens = [...rawTokens].sort((a, b) => {
    const dateDiff = String(b.queueDate ?? '').localeCompare(String(a.queueDate ?? ''))
    if (dateDiff !== 0) return dateDiff
    const seqDiff = parseTokenSequence(a.tokenNumber) - parseTokenSequence(b.tokenNumber)
    if (seqDiff !== 0) return seqDiff
    return String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? ''))
  })

  return {
    users,
    departments,
    doctors: normalizedDoctors,
    patients,
    appointments,
    queueTokens,
    notifications,
  }
}

/**
 * Seeds MongoDB on startup only when core collections (`users` and `doctors`) are empty.
 */
export async function seedIfEmpty(referenceDate = new Date()) {
  const [userCount, doctorCount] = await Promise.all([
    User.countDocuments({}),
    Doctor.countDocuments({}),
  ])

  if (userCount > 0 || doctorCount > 0) {
    return {
      seeded: false,
      reason: 'Core collections already populated.',
      userCount,
      doctorCount,
    }
  }

  const snapshot = buildSeedDocuments(referenceDate)
  await insertSeedSnapshot(snapshot)
  console.info(
    `[MediQueue Seed] Seeded ${snapshot.users.length} users, ${snapshot.doctors.length} doctors, ${snapshot.appointments.length} appointments.`
  )
  return {
    seeded: true,
    counts: {
      users: snapshot.users.length,
      departments: snapshot.departments.length,
      doctors: snapshot.doctors.length,
      patients: snapshot.patients.length,
      appointments: snapshot.appointments.length,
      queueTokens: snapshot.queueTokens.length,
      notifications: snapshot.notifications.length,
    },
  }
}

/**
 * Clears all 7 collections and inserts a fresh fictional demo dataset.
 * Never swallows DB errors; logs partial failures clearly.
 */
export async function resetDatabase(referenceDate = new Date()) {
  const snapshot = buildSeedDocuments(referenceDate)

  try {
    await runAtomicOperation({
      label: 'demo database reset',
      execute: async (session) => {
        await clearAllCollections(session)
        await insertSeedSnapshot(snapshot, session)
      },
    })
  } catch (err) {
    console.error('[MediQueue Seed] resetDatabase failed:', err)
    throw err
  }

  return fetchBootstrapSnapshot()
}
