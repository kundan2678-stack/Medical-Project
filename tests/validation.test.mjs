import assert from 'node:assert/strict'
import http from 'node:http'
import test from 'node:test'
import { createApp } from '../server/app.js'
import {
  ClinicSettings,
  Department,
  Doctor,
  Patient,
  User,
} from '../server/models/index.js'
import { signAuthToken } from '../server/utils/auth.js'
import {
  createClinicHelplineInputProps,
  createEmailInputProps,
  createIndianMobileInputProps,
  createPersonNameInputProps,
  createStrictIntegerInputProps,
  normalizeIndianMobilePaste,
} from '../src/utils/formInputGuards.js'
import {
  isValidClinicHelpline,
  isValidGender,
  isValidIndianMobile,
  isValidPatientAge,
  isValidStrictEmail,
  normalizePersonName,
  validateClinicSettingsInput,
  validateDepartmentInput,
  validateDoctorInput,
  validateLoginInput,
  validatePasswordStrength,
  validatePatientRegistrationInput,
  validatePersonName,
  validateScheduleSlotsInput,
  validateStaffUserInput,
  validateWalkInInput,
} from '../src/utils/validation.js'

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

test('field validators: person names, emails, passwords, ages, phones, and gender', () => {
  // 1. Names
  assert.equal(validatePersonName('Kunal').ok, true)
  assert.equal(validatePersonName('Dr. Aarav Mehta').ok, true)
  assert.equal(validatePersonName("O'Connor-Smith").ok, true)
  assert.equal(normalizePersonName('  Dr.   Aarav   Mehta  '), 'Dr. Aarav Mehta')
  assert.equal(validatePersonName('1234').ok, false)
  assert.equal(validatePersonName('Kunal@9').ok, false)
  assert.equal(validatePersonName('A').ok, false)
  assert.equal(validatePersonName('A'.repeat(61)).ok, false)
  assert.equal(validatePersonName(12345).ok, false)

  // 2. Emails
  assert.equal(isValidStrictEmail('user@example.com'), true)
  assert.equal(isValidStrictEmail('  Dr.Mehta@clinic.org  '), true)
  assert.equal(isValidStrictEmail('bad'), false)
  assert.equal(isValidStrictEmail('a@b'), false)
  assert.equal(isValidStrictEmail('a..b@c.com'), false)
  assert.equal(isValidStrictEmail('user @example.com'), false)
  assert.equal(isValidStrictEmail(`${'a'.repeat(245)}@example.com`), false)

  // 3. Passwords (registration complexity + UTF-8 byte limits vs login flexibility)
  assert.equal(validatePasswordStrength('Sh0rt!').ok, false) // < 8 bytes
  assert.equal(validatePasswordStrength(`Aa1!${'é'.repeat(35)}`).ok, false) // > 72 UTF-8 bytes
  assert.equal(validatePasswordStrength('weakpass').ok, false)
  assert.equal(validatePasswordStrength('NoSpecial123').ok, false)
  assert.equal(validatePasswordStrength('With Space1!').ok, false)
  assert.equal(validatePasswordStrength('StrongPass1!').ok, true)
  // Login must NOT restrict legacy password complexity
  assert.equal(validateLoginInput({ email: 'user@example.com', password: 'legacy' }).ok, true)
  assert.equal(validateLoginInput({ email: 'a..b@c.com', password: 'legacy' }).ok, false)

  // 4. Ages
  for (const validAge of [1, 10, 25, 120]) {
    assert.equal(isValidPatientAge(validAge), true)
  }
  for (const invalidAge of [-7, 0, 1.5, 150, 'abc', '07', '']) {
    assert.equal(isValidPatientAge(invalidAge), false)
  }

  // 5. Phones (strict 10-digit Indian mobile + optional clinic helpline)
  assert.equal(isValidIndianMobile('9876543210'), true)
  assert.equal(isValidIndianMobile('6123456789'), true)
  for (const badMobile of ['4727482942', '0123456789', '12345', 'abcdefghij', '+919876543210']) {
    assert.equal(isValidIndianMobile(badMobile), false, `expected invalid mobile ${badMobile}`)
  }

  assert.equal(isValidClinicHelpline(''), true)
  assert.equal(isValidClinicHelpline('+91 11-23456789'), true)
  assert.equal(isValidClinicHelpline('1800-123-4567'), true)
  assert.equal(isValidClinicHelpline('12345'), false)
  assert.equal(isValidClinicHelpline('abc-1234567'), false)

  // 6. Gender
  for (const g of ['Male', 'Female', 'Other']) {
    assert.equal(isValidGender(g), true)
  }
  assert.equal(isValidGender('invalid'), false)
  assert.equal(isValidGender(''), false)

  // 7. Doctor numeric / text / schedule bounds
  assert.equal(
    validateDoctorInput({
      name: 'Dr. Aarav Mehta',
      email: 'aarav@clinic.org',
      specialty: 'Cardiology',
      experience: 0,
      consultationFee: 100,
      departmentId: 'dept-1',
    }).ok,
    true
  )
  assert.equal(
    validateDoctorInput({
      name: 'Dr. 123',
      email: 'a..b@c.com',
      specialty: '123',
      experience: -1,
      consultationFee: 0,
      departmentId: '',
    }).fieldErrors.consultationFee !== undefined,
    true
  )
  assert.equal(
    validateDoctorInput({
      name: 'Dr. Aarav Mehta',
      email: 'aarav@clinic.org',
      specialty: 'Cardiology',
      experience: 2.5,
      consultationFee: 100.5,
      departmentId: 'dept-1',
    }).ok,
    false
  )
  assert.equal(
    validateScheduleSlotsInput({
      doctorId: 'doc-1',
      date: '2026-12-31',
      availableSlots: ['09:00', '10:00'],
      startTime: '14:00',
      endTime: '10:00',
      slotDuration: 30,
    }).ok,
    false
  )
  assert.equal(
    validateScheduleSlotsInput({
      doctorId: 'doc-1',
      date: '2026-12-31',
      availableSlots: ['09:00'],
      slotDuration: 2.5,
    }).ok,
    false
  )
})

test('input & paste guards sanitize and block invalid typing across names, emails, phones, and numbers', () => {
  // Person name guard allows Dr. prefix & blocks digits/symbols
  let currentName = ''
  const nameProps = createPersonNameInputProps(currentName, (v) => {
    currentName = v
  })
  let preventedDigit = false
  nameProps.onKeyDown({
    key: '9',
    preventDefault: () => {
      preventedDigit = true
    },
  })
  assert.equal(preventedDigit, true)

  let preventedBadPaste = false
  nameProps.onPaste({
    clipboardData: { getData: () => 'Kunal@9' },
    preventDefault: () => {
      preventedBadPaste = true
    },
  })
  assert.equal(preventedBadPaste, true)

  let preventedGoodPaste = false
  nameProps.onPaste({
    clipboardData: { getData: () => 'Dr. Aarav Mehta' },
    preventDefault: () => {
      preventedGoodPaste = true
    },
  })
  assert.equal(preventedGoodPaste, false)

  nameProps.onChange({ target: { value: '  Dr.   Aarav 99! Mehta' } })
  assert.equal(currentName, 'Dr. Aarav Mehta')

  // Indian mobile paste sanitizer strips spaces/hyphens & +91 or 0 only when 10 digits result
  assert.equal(normalizeIndianMobilePaste('+91 98765-43210'), '9876543210')
  assert.equal(normalizeIndianMobilePaste('0 98765-43210'), '9876543210')
  assert.equal(normalizeIndianMobilePaste('abcdefghij'), null)

  let phoneVal = ''
  const phoneProps = createIndianMobileInputProps(phoneVal, (v) => {
    phoneVal = v
  })
  phoneProps.onChange({ target: { value: '98abc765-4321099' } })
  assert.equal(phoneVal, '9876543210')

  // Email guard strips spaces
  let emailVal = ''
  const emailProps = createEmailInputProps(emailVal, (v) => {
    emailVal = v
  })
  emailProps.onChange({ target: { value: ' user@example.com ' } })
  assert.equal(emailVal, 'user@example.com')

  // Helpline guard allows leading + and digits/spaces/hyphens
  let helplineVal = ''
  const helplineProps = createClinicHelplineInputProps(helplineVal, (v) => {
    helplineVal = v
  })
  helplineProps.onChange({ target: { value: '+91 11-2345abc' } })
  assert.equal(helplineVal, '+91 11-2345')

  // Strict integer guard allows 0 when min=0 and rejects floats/leading zeros
  let expVal = ''
  const expProps = createStrictIntegerInputProps(expVal, (v) => {
    expVal = v
  }, { min: 0, max: 70, maxLength: 2 })
  expProps.onChange({ target: { value: '0', validity: { badInput: false } } })
  assert.equal(expVal, '0')
  expProps.onChange({ target: { value: '05', validity: { badInput: false } } })
  assert.equal(expVal, '0')
  expProps.onChange({ target: { value: '12', validity: { badInput: false } } })
  assert.equal(expVal, '12')
})

test('Mongoose schemas enforce strict field rules on User, Patient, Doctor, Department, and ClinicSettings', async () => {
  await assert.rejects(
    () =>
      new User({
        id: 'u1',
        name: 'Kunal@9',
        email: 'a..b@c.com',
        passwordHash: '$2a$10$hashhashhashhashhashha',
        role: 'PATIENT',
      }).validate(),
    (err) => Boolean(err?.errors?.name && err?.errors?.email)
  )

  await assert.rejects(
    () =>
      new Patient({
        id: 'p1',
        name: '1234',
        age: 0,
        phone: '4727482942',
        gender: 'invalid',
      }).validate(),
    (err) =>
      Boolean(
        err?.errors?.name &&
          err?.errors?.age &&
          err?.errors?.phone &&
          err?.errors?.gender
      )
  )

  await new Patient({
    id: 'p-ok',
    name: 'Kunal',
    age: 25,
    phone: '9876543210',
    gender: 'Male',
  }).validate()

  await assert.rejects(
    () =>
      new Doctor({
        id: 'd1',
        name: 'Dr. 123',
        email: 'a@b',
        specialty: 'Cardiology',
        experience: 1.5,
        consultationFee: 0,
        departmentId: 'dept-1',
      }).validate(),
    (err) =>
      Boolean(
        err?.errors?.name &&
          err?.errors?.email &&
          err?.errors?.experience &&
          err?.errors?.consultationFee
      )
  )

  await assert.rejects(
    () =>
      new ClinicSettings({
        id: 'default',
        clinicName: 'MediQueue',
        supportEmail: 'a..b@c.com',
        supportPhone: '123',
      }).validate(),
    (err) => Boolean(err?.errors?.supportEmail && err?.errors?.supportPhone)
  )

  await new Department({
    id: 'dept-ok',
    name: 'Cardiology',
    description: 'Heart and vascular care.',
  }).validate()
})

test('Express routes return HTTP 400 with { ok: false, error, code, fieldErrors } for invalid payloads', async (t) => {
  const { server, baseUrl } = await startTestServer()
  t.after(() => new Promise((resolve) => server.close(resolve)))

  const adminUser = {
    id: 'usr-admin-1',
    name: 'Jordan Brooks',
    email: 'admin@clinic.org',
    role: 'ADMIN',
    doctorId: null,
    isActive: true,
  }
  t.mock.method(User, 'findOne', (query) =>
    stubQuery(query.id === 'usr-admin-1' ? adminUser : null)
  )
  t.mock.method(ClinicSettings, 'findOne', () =>
    stubQuery({ id: 'default', clinicName: 'MediQueue' })
  )
  t.mock.method(Department, 'findOne', () => stubQuery({ id: 'dept-1', name: 'Cardiology' }))
  t.mock.method(Doctor, 'findOne', () => stubQuery({ id: 'doc-1', name: 'Dr. Aarav Mehta' }))

  const adminToken = signAuthToken(adminUser)

  // 1. Register returns multi-field fieldErrors
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Kunal@9',
      email: 'a..b@c.com',
      password: 'weak',
      age: 150,
      phone: '4727482942',
      gender: 'invalid',
    }),
  })
  assert.equal(regRes.status, 400)
  const regBody = await regRes.json()
  assert.equal(regBody.ok, false)
  assert.equal(regBody.code, 'VALIDATION_ERROR')
  assert.ok(regBody.fieldErrors.name)
  assert.ok(regBody.fieldErrors.email)
  assert.ok(regBody.fieldErrors.password)
  assert.ok(regBody.fieldErrors.age)
  assert.ok(regBody.fieldErrors.phone)
  assert.ok(regBody.fieldErrors.gender)

  // 2. Walk-in returns fieldErrors for phone/age/name/gender
  const walkInRes = await fetch(`${baseUrl}/api/queue/walk-in`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: '1234',
      age: -7,
      phone: '4727482942',
      gender: 'invalid',
      doctorId: 'doc-1',
    }),
  })
  assert.equal(walkInRes.status, 400)
  const walkInBody = await walkInRes.json()
  assert.equal(walkInBody.code, 'VALIDATION_ERROR')
  assert.ok(walkInBody.fieldErrors.name)
  assert.ok(walkInBody.fieldErrors.age)
  assert.ok(walkInBody.fieldErrors.phone)
  assert.ok(walkInBody.fieldErrors.gender)

  // 3. Doctor creation validates numeric fees & name strictly
  const docRes = await fetch(`${baseUrl}/api/doctors`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: '1234',
      email: 'a@b',
      specialty: 'Cardiology',
      experience: 1.5,
      consultationFee: 0,
      departmentId: 'dept-1',
    }),
  })
  assert.equal(docRes.status, 400)
  const docBody = await docRes.json()
  assert.equal(docBody.code, 'VALIDATION_ERROR')
  assert.ok(docBody.fieldErrors.name)
  assert.ok(docBody.fieldErrors.email)
  assert.ok(docBody.fieldErrors.experience)
  assert.ok(docBody.fieldErrors.consultationFee)

  // 4. Settings rejects wrong types & invalid email/phone with fieldErrors
  const settingsRes = await fetch(`${baseUrl}/api/settings`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      clinicName: 'MediQueue Clinic',
      supportEmail: 'a..b@c.com',
      supportPhone: '12345',
      address: 12345,
    }),
  })
  assert.equal(settingsRes.status, 400)
  const settingsBody = await settingsRes.json()
  assert.equal(settingsBody.code, 'VALIDATION_ERROR')
  assert.ok(settingsBody.fieldErrors.supportEmail)
  assert.ok(settingsBody.fieldErrors.supportPhone)
  assert.ok(settingsBody.fieldErrors.address)

  // 5. Schedule rejects invalid slotDuration & startTime > endTime
  const schedRes = await fetch(`${baseUrl}/api/doctors/doc-1/schedule`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      date: '2026-12-31',
      availableSlots: ['09:00'],
      startTime: '15:00',
      endTime: '10:00',
      slotDuration: 'abc',
    }),
  })
  assert.equal(schedRes.status, 400)
  const schedBody = await schedRes.json()
  assert.equal(schedBody.code, 'VALIDATION_ERROR')
  assert.ok(schedBody.fieldErrors.endTime)
  assert.ok(schedBody.fieldErrors.slotDuration)
})
