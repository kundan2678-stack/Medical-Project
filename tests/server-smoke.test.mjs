import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import http from 'node:http'
import test from 'node:test'
import { createApp, parseCorsOrigins } from '../server/app.js'
import { getDbConnectionState, resolveMongoUri } from '../server/config/db.js'
import { getJwtSecret, validateServerEnv } from '../server/config/env.js'
import { DEFAULT_CLINIC_SETTINGS } from '../server/services/settingsService.js'
import { Patient } from '../server/models/index.js'
import { createAgeInputProps } from '../src/utils/ageInput.js'
import { ApiError, apiRequest, normalizeApiBaseUrl } from '../src/services/apiClient.js'
import { setAuthToken } from '../src/services/authStorage.js'
import {
  deriveSchedulesFromDoctors,
  normalizeBootstrapPayload,
} from '../src/services/apiService.js'
import {
  isValidPatientAge,
  parseValidPatientAge,
  validateClinicSettingsInput,
  validatePasswordStrength,
  validatePatientRegistrationInput,
  validateWalkInInput,
} from '../src/utils/validation.js'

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

test('server config: env validation enforces production MONGODB_URI, JWT_SECRET, and explicit CORS_ORIGIN', () => {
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

  assert.throws(
    () =>
      getJwtSecret({
        NODE_ENV: 'production',
        JWT_SECRET: 'short-secret',
      }),
    /minimum 32 characters/
  )

  assert.throws(
    () =>
      parseCorsOrigins({
        NODE_ENV: 'production',
        CORS_ORIGIN: '*',
      }),
    /cannot contain "\*"/
  )

  assert.throws(
    () =>
      validateServerEnv({
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb+srv://cluster.example/mq',
        JWT_SECRET: 'x'.repeat(32),
      }),
    /CORS_ORIGIN environment variable must be set/
  )

  const validProd = validateServerEnv({
    NODE_ENV: 'production',
    MONGODB_URI: 'mongodb+srv://cluster.example/mq',
    JWT_SECRET: 'a'.repeat(36),
    CORS_ORIGIN: 'https://clinic.example.com',
  })
  assert.equal(validProd.corsOrigins, 'https://clinic.example.com')
})

test('server config: parseCorsOrigins supports default, single, and multi-origin dev values', () => {
  assert.equal(parseCorsOrigins({ NODE_ENV: 'development' }), 'http://localhost:5173')
  assert.deepEqual(
    parseCorsOrigins({
      NODE_ENV: 'development',
      CORS_ORIGIN: 'http://localhost:5173, https://mediqueue.example',
    }),
    ['http://localhost:5173', 'https://mediqueue.example']
  )
})

test('ClinicSettings defaults & validation avoid fake placeholders and enforce formats', () => {
  assert.equal(DEFAULT_CLINIC_SETTINGS.address, '')
  assert.equal(DEFAULT_CLINIC_SETTINGS.supportPhone, '')
  assert.equal(DEFAULT_CLINIC_SETTINGS.supportEmail, '')

  assert.equal(validateClinicSettingsInput({ clinicName: 'A' }).ok, false)
  assert.equal(
    validateClinicSettingsInput({
      clinicName: 'Care Clinic',
      supportEmail: 'invalid-email',
    }).ok,
    false
  )
  assert.equal(
    validateClinicSettingsInput({
      clinicName: 'Care Clinic',
      supportEmail: '',
      supportPhone: '',
    }).ok,
    true
  )

  assert.equal(validatePasswordStrength('short').ok, false)
  assert.equal(validatePasswordStrength('a'.repeat(73)).ok, false)
  assert.equal(validatePasswordStrength('StrongPass123!').ok, true)
})

test('dev seed CLI refuses production and requires --confirm-dev-seed', () => {
  const noFlag = spawnSync('node', ['server/scripts/seedDev.js'], {
    encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'development' },
  })
  assert.notEqual(noFlag.status, 0)
  assert.match(noFlag.stderr, /--confirm-dev-seed/)

  const prodBlocked = spawnSync(
    'node',
    ['server/scripts/seedDev.js', '--confirm-dev-seed'],
    {
      encoding: 'utf8',
      env: { ...process.env, NODE_ENV: 'production' },
    }
  )
  assert.notEqual(prodBlocked.status, 0)
  assert.match(prodBlocked.stderr, /forbidden when NODE_ENV=production/)
})

test('server HTTP smoke: health, removed /api/demo/reset, 404, malformed JSON, and unauthenticated protection', async (t) => {
  const { server, baseUrl } = await startTestServer()
  t.after(() => new Promise((resolve) => server.close(resolve)))

  const healthRes = await fetch(`${baseUrl}/api/health`)
  assert.equal(healthRes.status, 200)
  const healthBody = await healthRes.json()
  assert.equal(healthBody.ok, true)
  assert.equal(healthBody.data.dbConnected, getDbConnectionState().connected)

  // /api/demo/reset must no longer exist
  const resetRes = await fetch(`${baseUrl}/api/demo/reset`, { method: 'POST' })
  assert.equal(resetRes.status, 404)
  assert.equal((await resetRes.json()).code, 'ROUTE_NOT_FOUND')

  // Protected routes reject anonymous calls with 401
  const bootRes = await fetch(`${baseUrl}/api/bootstrap`)
  assert.equal(bootRes.status, 401)

  const settingsWriteRes = await fetch(`${baseUrl}/api/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clinicName: 'X' }),
  })
  assert.equal(settingsWriteRes.status, 401)

  // Bad JSON hits centralized 400 error handler
  const badJsonRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{invalid-json',
  })
  assert.equal(badJsonRes.status, 400)
  assert.equal((await badJsonRes.json()).code, 'INVALID_JSON')

  // Public auth validation catches missing/invalid credentials cleanly without DB
  const badLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'not-an-email', password: '' }),
  })
  assert.equal(badLoginRes.status, 400)

  const badRegisterRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Patient Zero',
      email: 'patient@clinic.org',
      password: '123',
      age: 30,
      phone: '555-1234',
      gender: 'Female',
    }),
  })
  assert.equal(badRegisterRes.status, 400)
})

test('frontend apiClient & apiService: auth header, 401 handler, error parsing, and schedule flattening', async () => {
  assert.equal(normalizeApiBaseUrl('https://api.example.com///'), 'https://api.example.com')
  assert.equal(normalizeApiBaseUrl(undefined), '')

  const mockSessionStore = new Map()
  const originalSessionStorage = globalThis.sessionStorage
  globalThis.sessionStorage = {
    getItem: (k) => (mockSessionStore.has(k) ? mockSessionStore.get(k) : null),
    setItem: (k, v) => mockSessionStore.set(k, String(v)),
    removeItem: (k) => mockSessionStore.delete(k),
  }

  try {
    setAuthToken('jwt-token-xyz')

    const okPayload = await apiRequest('/api/health', {
      baseUrl: 'https://api.example.com/',
      fetchImpl: async (url, init) => {
        assert.equal(url, 'https://api.example.com/api/health')
        assert.equal(init.headers.Authorization, 'Bearer jwt-token-xyz')
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ ok: true, data: { status: 'ok' } }),
        }
      },
    })
    assert.equal(okPayload.data.status, 'ok')

    await assert.rejects(
      () =>
        apiRequest('/api/appointments', {
          method: 'POST',
          body: { doctorId: 'doc-1' },
          fetchImpl: async () => ({
            ok: false,
            status: 409,
            headers: new Headers({ 'content-type': 'application/json' }),
            json: async () => ({
              ok: false,
              error: 'Doctor already booked at this slot.',
              code: 'BOOKING_CONFLICT',
            }),
          }),
        }),
      (err) =>
        err instanceof ApiError &&
        err.status === 409 &&
        err.code === 'BOOKING_CONFLICT' &&
        err.isNetworkError === false
    )

    await assert.rejects(
      () =>
        apiRequest('/api/bootstrap', {
          fetchImpl: async () => {
            throw new TypeError('Failed to fetch')
          },
        }),
      (err) =>
        err instanceof ApiError &&
        err.code === 'NETWORK_ERROR' &&
        err.isNetworkError === true
    )

    const doctors = [
      {
        id: 'doc-1',
        schedules: [{ id: 'sched-1', doctorId: 'doc-1', date: '2026-12-31', availableSlots: [] }],
      },
      {
        id: 'doc-2',
        schedules: [{ id: 'sched-2', doctorId: 'doc-2', date: '2026-12-31', availableSlots: ['10:00'] }],
      },
    ]
    assert.equal(deriveSchedulesFromDoctors(doctors).length, 2)
    const normalized = normalizeBootstrapPayload({ doctors })
    assert.equal(normalized.schedules.length, 2)
    assert.deepEqual(normalized.schedules[0].availableSlots, [])
  } finally {
    globalThis.sessionStorage = originalSessionStorage
  }
})

test('patient age & gender validation: rejects invalid ages, enforces Patient model bounds, and guards age inputs', async () => {
  const invalidAges = [-7, '-7', 0, '0', '07', 1.5, '1.5', 150, '150', '1e2', 'abc', '', null, true]
  for (const invalidAge of invalidAges) {
    assert.equal(isValidPatientAge(invalidAge), false, `expected invalid age ${String(invalidAge)}`)
    assert.equal(parseValidPatientAge(invalidAge), null)

    const regCheck = validatePatientRegistrationInput({
      name: 'Taylor Rivera',
      email: 'taylor@clinic.org',
      password: 'SecurePatientPass1!',
      age: invalidAge,
      phone: '9876543210',
      gender: 'Female',
    })
    assert.equal(regCheck.ok, false)

    const walkInCheck = validateWalkInInput({
      name: 'Taylor Rivera',
      age: invalidAge,
      phone: '9876543210',
      gender: 'Female',
      doctorId: 'doc-1',
    })
    assert.equal(walkInCheck.ok, false)
  }

  const validAges = [1, '1', 10, '10', 20, 25, '25', 30, 100, 120, '120']
  for (const validAge of validAges) {
    assert.equal(isValidPatientAge(validAge), true, `expected valid age ${String(validAge)}`)
    assert.equal(parseValidPatientAge(validAge), Number(validAge))
  }

  // Empty / placeholder gender rejected cleanly
  assert.equal(
    validatePatientRegistrationInput({
      name: 'Taylor Rivera',
      email: 'taylor@clinic.org',
      password: 'SecurePatientPass1!',
      age: 25,
      phone: '9876543210',
      gender: '',
    }).ok,
    false
  )
  assert.equal(
    validateWalkInInput({
      name: 'Taylor Rivera',
      age: 25,
      phone: '9876543210',
      gender: '',
      doctorId: 'doc-1',
    }).ok,
    false
  )

  // Mongoose Patient schema bounds + integer enforcement
  for (const badModelAge of [-7, 0, 1.5, 150]) {
    const doc = new Patient({
      id: 'pat-test-invalid',
      name: 'Test Patient',
      age: badModelAge,
      phone: '9876543210',
      gender: 'Female',
    })
    await assert.rejects(
      () => doc.validate(),
      (err) => Boolean(err?.errors?.age)
    )
  }

  for (const okModelAge of [1, 10, 25, 120]) {
    const doc = new Patient({
      id: 'pat-test-valid',
      name: 'Test Patient',
      age: okModelAge,
      phone: '9876543210',
      gender: 'Female',
    })
    await doc.validate()
  }

  // Frontend age input props & event guards
  const recordedChanges = []
  const ageProps = createAgeInputProps('1', (val) => recordedChanges.push(val))
  assert.equal(ageProps.type, 'number')
  assert.equal(ageProps.min, 1)
  assert.equal(ageProps.max, 120)
  assert.equal(ageProps.step, 1)
  assert.equal(ageProps.inputMode, 'numeric')

  for (const blockedKey of ['-', '+', 'e', 'E', '.', 'ArrowDown']) {
    let prevented = false
    ageProps.onKeyDown({
      key: blockedKey,
      currentTarget: { value: '1' },
      preventDefault: () => {
        prevented = true
      },
    })
    assert.equal(prevented, true, `expected key ${blockedKey} to be prevented`)
  }

  let arrowDownAllowedAtTwo = false
  const propsAtTwo = createAgeInputProps('2', () => {})
  propsAtTwo.onKeyDown({
    key: 'ArrowDown',
    currentTarget: { value: '2' },
    preventDefault: () => {
      arrowDownAllowedAtTwo = true
    },
  })
  assert.equal(arrowDownAllowedAtTwo, false)

  for (const badPaste of ['-7', '0', '07', '1.5', '150', 'abc', ' 25']) {
    let prevented = false
    ageProps.onPaste({
      clipboardData: { getData: () => badPaste },
      preventDefault: () => {
        prevented = true
      },
    })
    assert.equal(prevented, true, `expected paste "${badPaste}" to be prevented`)
  }

  let okPastePrevented = false
  ageProps.onPaste({
    clipboardData: { getData: () => '25' },
    preventDefault: () => {
      okPastePrevented = true
    },
  })
  assert.equal(okPastePrevented, false)

  let blurred = false
  ageProps.onWheel({
    currentTarget: {
      blur: () => {
        blurred = true
      },
    },
  })
  assert.equal(blurred, true)

  ageProps.onChange({ target: { value: '', validity: { badInput: true } } })
  ageProps.onChange({ target: { value: '0', validity: { badInput: false } } })
  ageProps.onChange({ target: { value: '07', validity: { badInput: false } } })
  ageProps.onChange({ target: { value: '1.5', validity: { badInput: false } } })
  ageProps.onChange({ target: { value: '150', validity: { badInput: false } } })
  assert.deepEqual(recordedChanges, [])

  for (const accepted of ['', '1', '10', '20', '25', '30', '100', '120']) {
    ageProps.onChange({ target: { value: accepted, validity: { badInput: false } } })
  }
  assert.deepEqual(recordedChanges, ['', '1', '10', '20', '25', '30', '100', '120'])
})

test('register HTTP endpoint rejects invalid ages and missing gender with 400 envelope', async (t) => {
  const { server, baseUrl } = await startTestServer()
  t.after(() => new Promise((resolve) => server.close(resolve)))

  for (const badAge of [-7, 0, 1.5, 150, '07', '']) {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Taylor Rivera',
        email: 'taylor@clinic.org',
        password: 'SecurePatientPass1!',
        age: badAge,
        phone: '9876543210',
        gender: 'Female',
      }),
    })
    assert.equal(res.status, 400, `expected 400 for register age=${String(badAge)}`)
    const body = await res.json()
    assert.equal(body.ok, false)
    assert.equal(body.code, 'VALIDATION_ERROR')
    assert.ok(body.fieldErrors?.age)
    assert.match(body.error, /age between 1 and 120/i)
  }

  const badGenderRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Taylor Rivera',
      email: 'taylor@clinic.org',
      password: 'SecurePatientPass1!',
      age: 25,
      phone: '9876543210',
      gender: '',
    }),
  })
  assert.equal(badGenderRes.status, 400)
  const badGenderBody = await badGenderRes.json()
  assert.equal(badGenderBody.ok, false)
  assert.equal(badGenderBody.code, 'VALIDATION_ERROR')
  assert.ok(badGenderBody.fieldErrors?.gender)
})
