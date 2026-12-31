import assert from 'node:assert/strict'
import http from 'node:http'
import test from 'node:test'
import { createApp, parseCorsOrigins } from '../server/app.js'
import { getDbConnectionState, resolveMongoUri } from '../server/config/db.js'
import { buildSeedDocuments } from '../server/seed/seedDatabase.js'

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

test('server config: resolveMongoUri handles env, dev fallback, and production guard', () => {
  assert.equal(
    resolveMongoUri({ NODE_ENV: 'development', MONGODB_URI: '  mongodb://example:27017/mq  ' }),
    'mongodb://example:27017/mq'
  )
  assert.equal(
    resolveMongoUri({ NODE_ENV: 'development' }),
    'mongodb://127.0.0.1:27017/mediqueue'
  )
  assert.throws(
    () => resolveMongoUri({ NODE_ENV: 'production' }),
    /MONGODB_URI environment variable must be set in production/
  )
})

test('server config: parseCorsOrigins supports default, single, and multi-origin env values', () => {
  assert.equal(parseCorsOrigins(undefined), 'http://localhost:5173')
  assert.equal(parseCorsOrigins('https://mediqueue.example'), 'https://mediqueue.example')
  assert.deepEqual(
    parseCorsOrigins('http://localhost:5173, https://mediqueue.example'),
    ['http://localhost:5173', 'https://mediqueue.example']
  )
})

test('server seed: buildSeedDocuments embeds doctor schedules and preserves all 7 collections', () => {
  const fixedNow = new Date(2026, 11, 31, 9, 0, 0)
  const snapshot = buildSeedDocuments(fixedNow)

  assert.equal(snapshot.users.length, 6)
  assert.equal(snapshot.departments.length, 5)
  assert.equal(snapshot.doctors.length, 5)
  assert.equal(snapshot.patients.length, 5)
  assert.equal(snapshot.appointments.length, 8)
  assert.equal(snapshot.queueTokens.length, 4)
  assert.equal(snapshot.notifications.length, 4)

  const doc1 = snapshot.doctors.find((d) => d.id === 'doc-1')
  assert.ok(doc1 && Array.isArray(doc1.schedules) && doc1.schedules.length === 2)
  assert.equal(
    snapshot.users.find((u) => u.id === 'user-doctor-1')?.doctorId,
    'doc-1'
  )
})

test('server HTTP smoke: health, 404 middleware, malformed JSON, and route input validation without MongoDB', async (t) => {
  const { server, baseUrl } = await startTestServer()
  t.after(() => new Promise((resolve) => server.close(resolve)))

  const healthRes = await fetch(`${baseUrl}/api/health`)
  assert.equal(healthRes.status, 200)
  const healthBody = await healthRes.json()
  assert.equal(healthBody.ok, true)
  assert.equal(healthBody.data.status, 'ok')
  assert.equal(healthBody.data.dbConnected, getDbConnectionState().connected)

  const notFoundRes = await fetch(`${baseUrl}/api/nonexistent-endpoint`)
  assert.equal(notFoundRes.status, 404)
  const notFoundBody = await notFoundRes.json()
  assert.equal(notFoundBody.ok, false)
  assert.equal(notFoundBody.code, 'ROUTE_NOT_FOUND')

  const badJsonRes = await fetch(`${baseUrl}/api/departments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{invalid-json',
  })
  assert.equal(badJsonRes.status, 400)
  const badJsonBody = await badJsonRes.json()
  assert.equal(badJsonBody.ok, false)
  assert.equal(badJsonBody.code, 'INVALID_JSON')

  const badDeptRes = await fetch(`${baseUrl}/api/departments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'A', description: 'ok' }),
  })
  assert.equal(badDeptRes.status, 400)
  assert.equal((await badDeptRes.json()).code, 'VALIDATION_ERROR')

  const blankExpDoctorRes = await fetch(`${baseUrl}/api/doctors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Dr. Test Validation',
      email: 'test.val@demo.mediqueue.local',
      specialty: 'Cardiology',
      experience: '',
      consultationFee: 75,
      departmentId: 'dept-cardiology',
    }),
  })
  assert.equal(blankExpDoctorRes.status, 400)
  assert.equal((await blankExpDoctorRes.json()).code, 'VALIDATION_ERROR')

  const badAvailabilityRes = await fetch(`${baseUrl}/api/doctors/doc-1/availability`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ available: 'yes' }),
  })
  assert.equal(badAvailabilityRes.status, 400)

  const badScheduleRes = await fetch(`${baseUrl}/api/doctors/doc-1/schedule`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ date: '2026-12-31', availableSlots: ['25:99'] }),
  })
  assert.equal(badScheduleRes.status, 400)

  const badApptRes = await fetch(`${baseUrl}/api/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      patientId: 'pat-1',
      doctorId: 'doc-1',
      date: '2026-02-30',
      time: '09:30',
    }),
  })
  assert.equal(badApptRes.status, 400)

  const badCheckInRes = await fetch(`${baseUrl}/api/queue/check-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  })
  assert.equal(badCheckInRes.status, 400)

  const badWalkInRes = await fetch(`${baseUrl}/api/queue/walk-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Alex Morgan',
      age: 200,
      phone: '555-0199',
      gender: 'Female',
      doctorId: 'doc-1',
    }),
  })
  assert.equal(badWalkInRes.status, 400)

  const badTokenStatusRes = await fetch(`${baseUrl}/api/queue/tokens/tok-1/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'UNKNOWN' }),
  })
  assert.equal(badTokenStatusRes.status, 400)

  const badAnalyticsRes = await fetch(`${baseUrl}/api/analytics?range=yearly`)
  assert.equal(badAnalyticsRes.status, 400)
})
