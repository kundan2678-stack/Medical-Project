import { parseTokenSequence } from '../../src/utils/queueRules.js'
import {
  Appointment,
  Department,
  Doctor,
  Notification,
  Patient,
  QueueToken,
  User,
} from '../models/index.js'
import {
  resolveAuthenticatedDoctor,
  resolveAuthenticatedPatient,
} from '../middleware/auth.js'
import { getPublicClinicSettings } from './settingsService.js'

function sortDoctorList(doctors = []) {
  return doctors.map((doc) => ({
    ...doc,
    schedules: [...(doc.schedules ?? [])].sort((a, b) => a.date.localeCompare(b.date)),
  }))
}

function sortQueueTokenList(tokens = []) {
  return [...tokens].sort((a, b) => {
    const dateDiff = String(b.queueDate ?? '').localeCompare(String(a.queueDate ?? ''))
    if (dateDiff !== 0) return dateDiff
    const seqDiff = parseTokenSequence(a.tokenNumber) - parseTokenSequence(b.tokenNumber)
    if (seqDiff !== 0) return seqDiff
    return String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? ''))
  })
}

function anonymizeOccupiedSlots(appointments = [], ownPatientId = null) {
  return appointments.map((appt) => ({
    ...(ownPatientId && appt.patientId === ownPatientId ? { id: appt.id } : {}),
    doctorId: appt.doctorId,
    date: appt.date,
    time: appt.time,
    status: appt.status,
    isWalkIn: Boolean(appt.isWalkIn),
  }))
}

/**
 * Builds an authenticated bootstrap payload strictly scoped to the signed-in user's role.
 */
export async function fetchScopedBootstrapSnapshot(authUser) {
  const role = String(authUser?.role ?? '').toUpperCase()
  const [settings, departments, doctors, notifications] = await Promise.all([
    getPublicClinicSettings(),
    Department.find({}, { _id: 0 }).sort({ name: 1, id: 1 }).lean(),
    Doctor.find({}, { _id: 0 }).sort({ name: 1, id: 1 }).lean(),
    Notification.find({ userId: authUser.id }, { _id: 0 })
      .sort({ createdAt: -1, id: 1 })
      .lean(),
  ])

  const normalizedDoctors = sortDoctorList(doctors)

  if (role === 'ADMIN') {
    const [users, patients, appointments, rawTokens] = await Promise.all([
      User.find({}, { _id: 0, passwordHash: 0 }).sort({ role: 1, name: 1, id: 1 }).lean(),
      Patient.find({}, { _id: 0 }).sort({ createdAt: 1, id: 1 }).lean(),
      Appointment.find({}, { _id: 0 }).sort({ date: -1, time: 1, id: 1 }).lean(),
      QueueToken.find({}, { _id: 0 }).lean(),
    ])
    return {
      settings,
      users,
      departments,
      doctors: normalizedDoctors,
      patients,
      appointments,
      occupiedSlots: anonymizeOccupiedSlots(appointments),
      queueTokens: sortQueueTokenList(rawTokens),
      notifications,
    }
  }

  if (role === 'RECEPTIONIST') {
    const [patients, appointments, rawTokens] = await Promise.all([
      Patient.find({}, { _id: 0 }).sort({ createdAt: 1, id: 1 }).lean(),
      Appointment.find({}, { _id: 0 }).sort({ date: -1, time: 1, id: 1 }).lean(),
      QueueToken.find({}, { _id: 0 }).lean(),
    ])
    return {
      settings,
      users: [],
      departments,
      doctors: normalizedDoctors,
      patients,
      appointments,
      occupiedSlots: anonymizeOccupiedSlots(appointments),
      queueTokens: sortQueueTokenList(rawTokens),
      notifications,
    }
  }

  if (role === 'DOCTOR') {
    const doctorProfile = await resolveAuthenticatedDoctor(authUser)
    if (!doctorProfile) {
      return {
        settings,
        users: [],
        departments,
        doctors: normalizedDoctors,
        patients: [],
        appointments: [],
        occupiedSlots: [],
        queueTokens: [],
        notifications,
      }
    }

    const [appointments, rawTokens] = await Promise.all([
      Appointment.find({ doctorId: doctorProfile.id }, { _id: 0 })
        .sort({ date: -1, time: 1, id: 1 })
        .lean(),
      QueueToken.find({ doctorId: doctorProfile.id }, { _id: 0 }).lean(),
    ])

    const patientIds = Array.from(
      new Set([
        ...appointments.map((a) => a.patientId),
        ...rawTokens.map((t) => t.patientId),
      ])
    )
    const patients = patientIds.length
      ? await Patient.find({ id: { $in: patientIds } }, { _id: 0 })
          .sort({ createdAt: 1, id: 1 })
          .lean()
      : []

    return {
      settings,
      users: [],
      departments,
      doctors: normalizedDoctors,
      patients,
      appointments,
      occupiedSlots: anonymizeOccupiedSlots(appointments),
      queueTokens: sortQueueTokenList(rawTokens),
      notifications,
    }
  }

  // PATIENT scope: only own patient profile, own appointments, own tokens, and anonymized slot occupancy
  const patientProfile = await resolveAuthenticatedPatient(authUser)
  const [ownAppointments, ownTokens, allAppointmentsForSlots] = await Promise.all([
    patientProfile
      ? Appointment.find({ patientId: patientProfile.id }, { _id: 0 })
          .sort({ date: -1, time: 1, id: 1 })
          .lean()
      : Promise.resolve([]),
    patientProfile
      ? QueueToken.find({ patientId: patientProfile.id }, { _id: 0 }).lean()
      : Promise.resolve([]),
    Appointment.find(
      { status: { $in: ['BOOKED', 'WAITING', 'CALLED', 'IN_CONSULTATION'] }, isWalkIn: { $ne: true } },
      { _id: 0, id: 1, patientId: 1, doctorId: 1, date: 1, time: 1, status: 1, isWalkIn: 1 }
    ).lean(),
  ])

  return {
    settings,
    users: [],
    departments,
    doctors: normalizedDoctors,
    patients: patientProfile ? [patientProfile] : [],
    appointments: ownAppointments,
    occupiedSlots: anonymizeOccupiedSlots(
      allAppointmentsForSlots,
      patientProfile?.id ?? null
    ),
    queueTokens: sortQueueTokenList(ownTokens),
    notifications,
  }
}
