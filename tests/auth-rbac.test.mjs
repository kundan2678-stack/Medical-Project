import assert from 'node:assert/strict'
import http from 'node:http'
import test from 'node:test'
import { createApp } from '../server/app.js'
import {
  Appointment,
  Department,
  Doctor,
  Notification,
  Patient,
  QueueToken,
  User,
} from '../server/models/index.js'
import {
  hashPassword,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
} from '../server/utils/auth.js'

process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'mediqueue-test-secret-key-minimum-32-chars'

function stubQuery(value) {
  return {
    select: () => stubQuery(value),
    sort: () => stubQuery(value),
    lean: async () => value,
  }
}

async function startTestServer() {
  const app = createApp()
  const server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  return {
    server,
    baseUrl: `http://127.0.0.1:${address.port}`,
  }
}

test('auth utils: hashes passwords with bcryptjs, enforces byte bounds, and signs/verifies JWT', async () => {
  await assert.rejects(() => hashPassword('short'), /at least 8 characters/)
  await assert.rejects(() => hashPassword('a'.repeat(73)), /too long/i)

  const hash = await hashPassword('ClinicPass2026!')
  assert.ok(hash.startsWith('$2'))
  assert.equal(await verifyPassword('ClinicPass2026!', hash), true)
  assert.equal(await verifyPassword('WrongPass2026!', hash), false)

  const token = signAuthToken({
    id: 'usr-admin-1',
    role: 'admin',
    email: 'admin@clinic.org',
    doctorId: null,
  })
  const decoded = verifyAuthToken(token)
  assert.equal(decoded.sub, 'usr-admin-1')
  assert.equal(decoded.role, 'ADMIN')
})

test('auth register route forces role=PATIENT regardless of body and rejects non-admin privilege escalation', async (t) => {
  const { server, baseUrl } = await startTestServer()
  t.after(() => new Promise((resolve) => server.close(resolve)))

  let capturedUserPayload = null
  t.mock.method(User, 'findOne', () => stubQuery(null))
  t.mock.method(User, 'create', async (docs) => {
    capturedUserPayload = docs[0]
    return [
      {
        toObject: () => ({ ...docs[0] }),
      },
    ]
  })
  t.mock.method(Patient, 'create', async (docs) => [
    {
      toObject: () => ({ ...docs[0] }),
    },
  ])

  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Taylor Rivera',
      email: 'Taylor@Clinic.org',
      password: 'SecurePatientPass1!',
      age: 31,
      phone: '9876543210',
      gender: 'Female',
      role: 'ADMIN',
      isActive: true,
      doctorId: 'doc-1',
    }),
  })

  assert.equal(res.status, 201)
  const body = await res.json()
  assert.equal(body.ok, true)
  assert.equal(capturedUserPayload.role, 'PATIENT')
  assert.equal(capturedUserPayload.doctorId, null)
  assert.equal(body.data.user.role, 'PATIENT')
  assert.equal(body.data.user.passwordHash, undefined)
  assert.ok(body.data.token)
})

test('RBAC & ownership middleware enforces roles, blocks cross-patient reads/cancellations, and checks deactivated accounts', async (t) => {
  const { server, baseUrl } = await startTestServer()
  t.after(() => new Promise((resolve) => server.close(resolve)))

  const usersById = {
    'usr-patient-1': {
      id: 'usr-patient-1',
      name: 'Pat One',
      email: 'pat1@clinic.org',
      role: 'PATIENT',
      doctorId: null,
      isActive: true,
    },
    'usr-doctor-1': {
      id: 'usr-doctor-1',
      name: 'Dr. One',
      email: 'doc1@clinic.org',
      role: 'DOCTOR',
      doctorId: 'doc-1',
      isActive: true,
    },
    'usr-inactive-1': {
      id: 'usr-inactive-1',
      name: 'Disabled Staff',
      email: 'disabled@clinic.org',
      role: 'RECEPTIONIST',
      doctorId: null,
      isActive: false,
    },
  }

  t.mock.method(User, 'findOne', (query) => stubQuery(usersById[query.id] ?? null))
  t.mock.method(Patient, 'findOne', (query) =>
    stubQuery(
      query.userId === 'usr-patient-1'
        ? { id: 'pat-1', userId: 'usr-patient-1', name: 'Pat One' }
        : null
    )
  )
  t.mock.method(Doctor, 'findOne', (query) =>
    stubQuery(
      query.id === 'doc-1'
        ? { id: 'doc-1', name: 'Dr. One', email: 'doc1@clinic.org' }
        : null
    )
  )
  t.mock.method(Appointment, 'findOne', (query) =>
    stubQuery(
      query.id === 'apt-other-patient'
        ? {
            id: 'apt-other-patient',
            patientId: 'pat-999',
            doctorId: 'doc-1',
            status: 'BOOKED',
          }
        : null
    )
  )
  t.mock.method(Notification, 'findOne', (query) =>
    stubQuery(
      query.id === 'notif-other'
        ? { id: 'notif-other', userId: 'usr-doctor-1', isRead: false }
        : null
    )
  )
  t.mock.method(QueueToken, 'findOne', (query) =>
    stubQuery(
      query.id === 'tok-other-doc'
        ? { id: 'tok-other-doc', doctorId: 'doc-2', queueDate: '2026-12-31', status: 'WAITING' }
        : null
    )
  )
  t.mock.method(Department, 'find', () => stubQuery([]))

  const patientToken = signAuthToken(usersById['usr-patient-1'])
  const doctorToken = signAuthToken(usersById['usr-doctor-1'])
  const disabledToken = signAuthToken(usersById['usr-inactive-1'])

  // 1. Deactivated user rejected with 403
  const disabledRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${disabledToken}` },
  })
  assert.equal(disabledRes.status, 403)

  // 2. Patient cannot access Admin endpoints (settings, staff users, department write, doctor write)
  const adminUsersRes = await fetch(`${baseUrl}/api/admin/users`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  assert.equal(adminUsersRes.status, 403)

  const settingsPutRes = await fetch(`${baseUrl}/api/settings`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${patientToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ clinicName: 'Hacked Clinic' }),
  })
  assert.equal(settingsPutRes.status, 403)

  const deptPostRes = await fetch(`${baseUrl}/api/departments`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${doctorToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name: 'Neurology', description: 'Brain care' }),
  })
  assert.equal(deptPostRes.status, 403)

  // 3. Patient cannot view or cancel another patient's appointments or book as another patient
  const otherApptList = await fetch(`${baseUrl}/api/appointments?patientId=pat-999`, {
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  assert.equal(otherApptList.status, 403)

  const otherCancelRes = await fetch(`${baseUrl}/api/appointments/apt-other-patient/cancel`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  assert.equal(otherCancelRes.status, 403)

  const bookOtherPatientRes = await fetch(`${baseUrl}/api/appointments`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${patientToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      patientId: 'pat-999',
      doctorId: 'doc-1',
      date: '2026-12-31',
      time: '10:00',
    }),
  })
  assert.equal(bookOtherPatientRes.status, 403)

  // 4. Doctor cannot edit another doctor's schedule or queue token
  const otherDocScheduleRes = await fetch(`${baseUrl}/api/doctors/doc-2/schedule`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${doctorToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ date: '2026-12-31', availableSlots: [] }),
  })
  assert.equal(otherDocScheduleRes.status, 403)

  const otherDocTokenRes = await fetch(`${baseUrl}/api/queue/tokens/tok-other-doc/status`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${doctorToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status: 'IN_CONSULTATION' }),
  })
  assert.equal(otherDocTokenRes.status, 403)

  // 5. Patient cannot mark another user's notification read
  const otherNotifRes = await fetch(`${baseUrl}/api/notifications/notif-other/read`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${patientToken}` },
  })
  assert.equal(otherNotifRes.status, 403)
})

test('register and walk-in endpoints validate age (1..120 integers) and gender cleanly', async (t) => {
  const { server, baseUrl } = await startTestServer()
  t.after(() => new Promise((resolve) => server.close(resolve)))

  const receptionistUser = {
    id: 'usr-recep-1',
    name: 'Front Desk',
    email: 'desk@clinic.org',
    role: 'RECEPTIONIST',
    doctorId: null,
    isActive: true,
  }
  const doctorDoc = {
    id: 'doc-1',
    name: 'Dr. One',
    email: 'doc1@clinic.org',
    departmentId: 'dept-1',
    available: true,
    schedules: [],
  }

  t.mock.method(User, 'findOne', (query) =>
    stubQuery(query.id === 'usr-recep-1' ? receptionistUser : null)
  )
  t.mock.method(User, 'create', async (docs) => [{ toObject: () => ({ ...docs[0] }) }])
  t.mock.method(Patient, 'create', async (docs) => [{ toObject: () => ({ ...docs[0] }) }])
  t.mock.method(Doctor, 'findOne', (query) =>
    stubQuery(query.id === 'doc-1' ? doctorDoc : null)
  )
  t.mock.method(Doctor, 'find', () => stubQuery([doctorDoc]))
  t.mock.method(QueueToken, 'find', () => stubQuery([]))
  t.mock.method(QueueToken, 'create', async (docs) => [{ toObject: () => ({ ...docs[0] }) }])
  t.mock.method(Appointment, 'create', async (docs) => [{ toObject: () => ({ ...docs[0] }) }])

  // Valid whole-number ages accepted on /api/auth/register
  for (const validAge of [1, 10, 25, 120]) {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Patient Valid',
        email: `patient-${validAge}@clinic.org`,
        password: 'SecurePatientPass1!',
        age: validAge,
        phone: '9876543210',
        gender: 'Female',
      }),
    })
    assert.equal(res.status, 201, `expected 201 for valid register age=${validAge}`)
    const body = await res.json()
    assert.equal(body.ok, true)
    assert.equal(body.data.patient.age, validAge)
  }

  const receptionistToken = signAuthToken(receptionistUser)

  // Invalid ages and empty gender rejected on /api/queue/walk-in with 400 + VALIDATION_ERROR
  for (const invalidAge of [-7, 0, 1.5, 150, '07', '']) {
    const res = await fetch(`${baseUrl}/api/queue/walk-in`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${receptionistToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Walk In Patient',
        age: invalidAge,
        phone: '9876543211',
        gender: 'Male',
        doctorId: 'doc-1',
      }),
    })
    assert.equal(res.status, 400, `expected 400 for walk-in age=${String(invalidAge)}`)
    const body = await res.json()
    assert.equal(body.ok, false)
    assert.equal(body.code, 'VALIDATION_ERROR')
  }

  const badWalkInGenderRes = await fetch(`${baseUrl}/api/queue/walk-in`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${receptionistToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'Walk In Patient',
      age: 25,
      phone: '9876543211',
      gender: '',
      doctorId: 'doc-1',
    }),
  })
  assert.equal(badWalkInGenderRes.status, 400)
  assert.equal((await badWalkInGenderRes.json()).code, 'VALIDATION_ERROR')

  // Valid walk-in age succeeds with integer persisted
  const okWalkInRes = await fetch(`${baseUrl}/api/queue/walk-in`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${receptionistToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'Walk In Patient',
      age: 25,
      phone: '9876543211',
      gender: 'Other',
      doctorId: 'doc-1',
    }),
  })
  assert.equal(okWalkInRes.status, 201)
  const okWalkInBody = await okWalkInRes.json()
  assert.equal(okWalkInBody.ok, true)
  assert.equal(okWalkInBody.data.patient.age, 25)
})
