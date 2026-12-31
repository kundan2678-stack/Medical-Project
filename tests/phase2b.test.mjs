import assert from 'node:assert/strict'
import test from 'node:test'
import { createSeedData } from '../src/data/seedData.js'
import {
  saveDoctorSchedule,
  updateDoctorAvailability,
} from '../src/services/doctorService.js'
import { createPatient, getPatientById } from '../src/services/patientService.js'
import {
  callNextPatient,
  cancelQueueEntry,
  checkInAppointment,
  completeConsultation,
  getNextPatient,
  getQueueByDoctor,
  registerWalkIn,
  startConsultation,
} from '../src/services/queueService.js'
import {
  initializeStorage,
  readEntityCollectionResult,
  STORAGE_KEYS,
} from '../src/services/storageService.js'
import {
  checkBookingConflict,
  getSlotBreakdownForDoctor,
} from '../src/utils/appointmentRules.js'
import {
  generateNextTokenNumber,
  getNextWaitingToken,
  parseTokenSequence,
  sortWaitingTokens,
  validateQueueTransition,
} from '../src/utils/queueRules.js'
import { validateScheduleSlotsInput, validateWalkInInput } from '../src/utils/validation.js'

function createMockStorage() {
  const store = new Map()
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  }
}

test('storageService: readEntityCollectionResult distinguishes read/corrupt failures from empty arrays', () => {
  const mock = createMockStorage()
  initializeStorage(mock)

  const okRes = readEntityCollectionResult(STORAGE_KEYS.DOCTORS, [], mock)
  assert.equal(okRes.ok, true)
  assert.equal(okRes.data.length, 5)

  mock.setItem(STORAGE_KEYS.QUEUE_TOKENS, '{corrupt')
  const corruptRes = readEntityCollectionResult(STORAGE_KEYS.QUEUE_TOKENS, [], mock)
  assert.equal(corruptRes.ok, false)
  assert.equal(corruptRes.data, null)
  assert.ok(corruptRes.error)

  const throwingStorage = {
    getItem: () => {
      throw new Error('Blocked')
    },
  }
  const failRes = readEntityCollectionResult(STORAGE_KEYS.APPOINTMENTS, [], throwingStorage)
  assert.equal(failRes.ok, false)
  assert.equal(failRes.data, null)
  assert.ok(failRes.error)
})

test('queueRules: numeric token ordering sorts TOK-99 before TOK-100 and generates unique daily doctor tokens', () => {
  assert.equal(parseTokenSequence('TOK-99'), 99)
  assert.equal(parseTokenSequence('TOK-100'), 100)

  const unsorted = [
    { id: 't100', tokenNumber: 'TOK-100', status: 'WAITING', createdAt: '2026-12-31T08:00:00Z' },
    { id: 't99', tokenNumber: 'TOK-99', status: 'WAITING', createdAt: '2026-12-31T09:00:00Z' },
    { id: 't100b', tokenNumber: 'TOK-100', status: 'WAITING', createdAt: '2026-12-31T07:55:00Z' },
  ]
  const sorted = sortWaitingTokens(unsorted)
  assert.deepEqual(
    sorted.map((t) => t.id),
    ['t99', 't100b', 't100']
  )

  const fixedNow = new Date(2026, 11, 31, 9, 0, 0)
  const seed = createSeedData(fixedNow)
  const today = '2026-12-31'

  assert.equal(
    generateNextTokenNumber({
      doctorId: 'doc-1',
      queueDate: today,
      queueTokens: seed.queueTokens,
      doctors: seed.doctors,
    }),
    'TOK-103'
  )
  assert.equal(
    generateNextTokenNumber({
      doctorId: 'doc-2',
      queueDate: today,
      queueTokens: seed.queueTokens,
      doctors: seed.doctors,
    }),
    'TOK-202'
  )
  assert.equal(
    generateNextTokenNumber({
      doctorId: 'doc-3',
      queueDate: today,
      queueTokens: seed.queueTokens,
      doctors: seed.doctors,
    }),
    'TOK-301'
  )

  const nextForDoc1 = getNextWaitingToken({
    doctorId: 'doc-1',
    queueDate: today,
    queueTokens: seed.queueTokens,
  })
  assert.equal(nextForDoc1?.id, 'tok-2')
})

test('queueRules: transition matrix and single-active CALLED / IN_CONSULTATION guard', () => {
  const fixedNow = new Date(2026, 11, 31, 9, 0, 0)
  const seed = createSeedData(fixedNow)
  const today = '2026-12-31'

  // doc-1 already has tok-1 IN_CONSULTATION today -> cannot call or start tok-2
  const blockCall = validateQueueTransition({
    currentStatus: 'WAITING',
    nextStatus: 'CALLED',
    doctorId: 'doc-1',
    queueDate: today,
    queueTokens: seed.queueTokens,
    excludeTokenId: 'tok-2',
  })
  assert.equal(blockCall.ok, false)

  // doc-1 tok-1 can complete consultation
  const allowComplete = validateQueueTransition({
    currentStatus: 'IN_CONSULTATION',
    nextStatus: 'COMPLETED',
    doctorId: 'doc-1',
    queueDate: today,
    queueTokens: seed.queueTokens,
    excludeTokenId: 'tok-1',
  })
  assert.equal(allowComplete.ok, true)

  // Cannot cancel an IN_CONSULTATION entry
  const blockCancel = validateQueueTransition({
    currentStatus: 'IN_CONSULTATION',
    nextStatus: 'CANCELLED',
    doctorId: 'doc-1',
    queueDate: today,
    queueTokens: seed.queueTokens,
    excludeTokenId: 'tok-1',
  })
  assert.equal(blockCancel.ok, false)
})

test('appointmentRules: excludes isWalkIn: true appointments from SlotPicker and scheduled conflicts', () => {
  const fixedNow = new Date(2026, 11, 31, 8, 0, 0)
  const seed = createSeedData(fixedNow)
  const today = '2026-12-31'
  const doc1 = seed.doctors.find((d) => d.id === 'doc-1')

  const appointmentsWithWalkIn = [
    ...seed.appointments,
    {
      id: 'apt-walkin-1',
      patientId: 'pat-4',
      doctorId: 'doc-1',
      departmentId: 'dept-cardiology',
      date: today,
      time: '10:17',
      isWalkIn: true,
      status: 'WAITING',
      tokenId: 'tok-walkin-1',
      createdAt: fixedNow.toISOString(),
      updatedAt: fixedNow.toISOString(),
    },
  ]

  const breakdown = getSlotBreakdownForDoctor({
    doctor: doc1,
    date: today,
    schedules: seed.schedules,
    appointments: appointmentsWithWalkIn,
    now: fixedNow,
  })
  assert.equal(breakdown.slots.some((s) => s.time === '10:17'), false)

  // Scheduled booking at 10:30 does not collide with walk-in even if walk-in happened at 10:30
  const walkInAtTenThirty = appointmentsWithWalkIn.map((a) =>
    a.id === 'apt-walkin-1' ? { ...a, time: '10:30' } : a
  )
  const conflictRes = checkBookingConflict({
    patientId: 'pat-5',
    doctorId: 'doc-1',
    date: today,
    time: '10:30',
    appointments: walkInAtTenThirty,
  })
  assert.equal(conflictRes.ok, true)
})

test('doctorService: updateDoctorAvailability and saveDoctorSchedule flag affected appointments non-destructively', () => {
  const fixedNow = new Date(2026, 11, 31, 8, 0, 0)
  const mock = createMockStorage()
  initializeStorage(mock)
  const seed = createSeedData(fixedNow)
  mock.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(seed.schedules))
  mock.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(seed.appointments))

  const availRes = updateDoctorAvailability('doc-1', false, mock, fixedNow)
  assert.equal(availRes.ok, true)
  assert.equal(availRes.data.available, false)
  assert.ok(availRes.affectedAppointments.length >= 3)
  assert.ok(availRes.warning)

  // Active appointments were NOT cancelled or deleted
  const storedAppts = JSON.parse(mock.getItem(STORAGE_KEYS.APPOINTMENTS))
  assert.equal(storedAppts.length, seed.appointments.length)

  // Marking today closed (availableSlots: []) flags doc-1 active appointments today without cancelling them
  assert.equal(
    validateScheduleSlotsInput({ doctorId: 'doc-1', date: '2026-12-31', availableSlots: [] }).ok,
    true
  )
  const closeRes = saveDoctorSchedule(
    { doctorId: 'doc-1', date: '2026-12-31', availableSlots: [] },
    mock
  )
  assert.equal(closeRes.ok, true)
  assert.deepEqual(closeRes.data.availableSlots, [])
  assert.equal(closeRes.affectedAppointments.length, 3)
  assert.ok(closeRes.warning)
})

test('patientService and validation: validates walk-in form and creates fictional walk-in patient', () => {
  const mock = createMockStorage()
  initializeStorage(mock)

  assert.equal(
    validateWalkInInput({
      name: '',
      age: 30,
      phone: '9876543210',
      gender: 'Female',
      doctorId: 'doc-1',
    }).ok,
    false
  )
  assert.equal(
    validateWalkInInput({
      name: 'Alex Mercer',
      age: 150,
      phone: '9876543210',
      gender: 'Male',
      doctorId: 'doc-1',
    }).ok,
    false
  )
  assert.equal(
    validateWalkInInput({
      name: 'Alex Mercer',
      age: 32,
      phone: 'bad',
      gender: 'Male',
      doctorId: 'doc-1',
    }).ok,
    false
  )

  const created = createPatient(
    { name: 'Alex Mercer', age: 32, phone: '9876543210', gender: 'Male' },
    mock
  )
  assert.equal(created.ok, true)
  assert.equal(created.data.userId, '')
  assert.equal(getPatientById(created.data.id, mock)?.name, 'Alex Mercer')
})

test('queueService: checkInAppointment enforces today-only, prevents duplicates, and uses readEntityCollectionResult on rollback', () => {
  const fixedNow = new Date(2026, 11, 31, 9, 0, 0)
  const mock = createMockStorage()
  initializeStorage(mock)
  const seed = createSeedData(fixedNow)
  mock.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(seed.schedules))
  mock.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(seed.appointments))
  mock.setItem(STORAGE_KEYS.QUEUE_TOKENS, JSON.stringify(seed.queueTokens))
  mock.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(seed.notifications))

  // Future appointment apt-2 (tomorrow) cannot be checked in today
  const futureCheckIn = checkInAppointment('apt-2', mock, fixedNow)
  assert.equal(futureCheckIn.ok, false)

  // Already checked-in apt-5 cannot generate a duplicate token
  const dupCheckIn = checkInAppointment('apt-5', mock, fixedNow)
  assert.equal(dupCheckIn.ok, false)

  // Rollback when appointments write fails removes newly inserted token cleanly
  const tokenCountBefore = JSON.parse(mock.getItem(STORAGE_KEYS.QUEUE_TOKENS)).length
  const failApptWriteStorage = {
    getItem: (k) => mock.getItem(k),
    setItem: (k, v) => {
      if (k === STORAGE_KEYS.APPOINTMENTS) {
        const e = new Error('Appt fail')
        e.name = 'QuotaExceededError'
        throw e
      }
      mock.setItem(k, v)
    },
  }
  const failRes = checkInAppointment('apt-6', failApptWriteStorage, fixedNow)
  assert.equal(failRes.ok, false)
  assert.equal(JSON.parse(mock.getItem(STORAGE_KEYS.QUEUE_TOKENS)).length, tokenCountBefore)

  // Status-aware rollback read failure must NOT overwrite queue_tokens with []
  let failQueueReadDuringRollback = false
  const corruptRollbackReadStorage = {
    getItem: (k) => {
      if (k === STORAGE_KEYS.QUEUE_TOKENS && failQueueReadDuringRollback) {
        throw new Error('Storage read blocked')
      }
      return mock.getItem(k)
    },
    setItem: (k, v) => {
      if (k === STORAGE_KEYS.APPOINTMENTS) {
        failQueueReadDuringRollback = true
        const e = new Error('Appt fail')
        e.name = 'QuotaExceededError'
        throw e
      }
      mock.setItem(k, v)
    },
  }
  const partialFail = checkInAppointment('apt-6', corruptRollbackReadStorage, fixedNow)
  assert.equal(partialFail.ok, false)
  assert.equal(partialFail.partialWrite, true)
  assert.ok(partialFail.rollbackError)
  assert.ok(partialFail.warning)
  // Original tokens + new token remained intact instead of being wiped to []
  assert.equal(JSON.parse(mock.getItem(STORAGE_KEYS.QUEUE_TOKENS)).length, tokenCountBefore + 1)

  // Reset mock for clean check-in pass
  mock.setItem(STORAGE_KEYS.QUEUE_TOKENS, JSON.stringify(seed.queueTokens))
  const okCheckIn = checkInAppointment('apt-6', mock, fixedNow)
  assert.equal(okCheckIn.ok, true)
  assert.equal(okCheckIn.data.appointment.status, 'WAITING')
  assert.equal(okCheckIn.data.token.tokenNumber, 'TOK-103')
  assert.equal(okCheckIn.data.token.queueDate, '2026-12-31')
})

test('queueService: registerWalkIn respects closed days, allows same-minute walk-ins, and rolls back safely', () => {
  const fixedNow = new Date(2026, 11, 31, 10, 17, 0)
  const mock = createMockStorage()
  initializeStorage(mock)
  const seed = createSeedData(fixedNow)
  mock.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(seed.schedules))
  mock.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(seed.appointments))
  mock.setItem(STORAGE_KEYS.QUEUE_TOKENS, JSON.stringify(seed.queueTokens))

  // Unavailable doctor doc-4 rejected
  const unavailRes = registerWalkIn(
    { name: 'Sam Taylor', age: 30, phone: '9876543211', gender: 'Other', doctorId: 'doc-4' },
    mock,
    fixedNow
  )
  assert.equal(unavailRes.ok, false)

  // Closed day (availableSlots: []) for doc-5 today rejected even though doc-5.available is true
  mock.setItem(
    STORAGE_KEYS.SCHEDULES,
    JSON.stringify([
      ...seed.schedules.filter((s) => !(s.doctorId === 'doc-5' && s.date === '2026-12-31')),
      {
        id: 'sched-doc5-closed',
        doctorId: 'doc-5',
        date: '2026-12-31',
        startTime: '09:00',
        endTime: '14:00',
        slotDuration: 30,
        availableSlots: [],
      },
    ])
  )
  const closedRes = registerWalkIn(
    { name: 'Sam Taylor', age: 30, phone: '9876543211', gender: 'Other', doctorId: 'doc-5' },
    mock,
    fixedNow
  )
  assert.equal(closedRes.ok, false)

  // Two walk-ins in the exact same minute for doc-3 both succeed
  const w1 = registerWalkIn(
    { name: 'Sam Taylor', age: 30, phone: '9876543211', gender: 'Other', doctorId: 'doc-3' },
    mock,
    fixedNow
  )
  const w2 = registerWalkIn(
    { name: 'Riley Jordan', age: 45, phone: '9876543212', gender: 'Female', doctorId: 'doc-3' },
    mock,
    fixedNow
  )
  assert.equal(w1.ok, true)
  assert.equal(w2.ok, true)
  assert.equal(w1.data.appointment.isWalkIn, true)
  assert.equal(w1.data.token.tokenNumber, 'TOK-301')
  assert.equal(w2.data.token.tokenNumber, 'TOK-302')

  // Rollback when appointment save fails removes newly inserted patient and token cleanly
  const patCountBefore = JSON.parse(mock.getItem(STORAGE_KEYS.PATIENTS)).length
  const tokCountBefore = JSON.parse(mock.getItem(STORAGE_KEYS.QUEUE_TOKENS)).length
  const failApptMock = {
    getItem: (k) => mock.getItem(k),
    setItem: (k, v) => {
      if (k === STORAGE_KEYS.APPOINTMENTS) {
        const e = new Error('Quota')
        e.name = 'QuotaExceededError'
        throw e
      }
      mock.setItem(k, v)
    },
  }
  const failWalkIn = registerWalkIn(
    { name: 'Rollback Test', age: 25, phone: '9876543213', gender: 'Male', doctorId: 'doc-3' },
    failApptMock,
    fixedNow
  )
  assert.equal(failWalkIn.ok, false)
  assert.equal(JSON.parse(mock.getItem(STORAGE_KEYS.PATIENTS)).length, patCountBefore)
  assert.equal(JSON.parse(mock.getItem(STORAGE_KEYS.QUEUE_TOKENS)).length, tokCountBefore)
})

test('queueService: callNextPatient uses numeric token order and enforces full consultation lifecycle', () => {
  const fixedNow = new Date(2026, 11, 31, 9, 30, 0)
  const mock = createMockStorage()
  initializeStorage(mock)
  const seed = createSeedData(fixedNow)
  mock.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(seed.schedules))
  mock.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(seed.appointments))
  mock.setItem(STORAGE_KEYS.QUEUE_TOKENS, JSON.stringify(seed.queueTokens))

  const today = '2026-12-31'

  // Check in apt-6 (11:30) as TOK-103, then register walk-in (09:30) as TOK-104
  const checkIn103 = checkInAppointment('apt-6', mock, fixedNow)
  assert.equal(checkIn103.data.token.tokenNumber, 'TOK-103')
  const walkIn104 = registerWalkIn(
    { name: 'WalkIn Later', age: 29, phone: '9876543214', gender: 'Female', doctorId: 'doc-1' },
    mock,
    fixedNow
  )
  assert.equal(walkIn104.data.token.tokenNumber, 'TOK-104')

  // doc-1 currently has tok-1 (TOK-101) IN_CONSULTATION -> callNextPatient blocked until completed
  assert.equal(callNextPatient('doc-1', today, mock, fixedNow).ok, false)

  // Complete tok-1 / apt-1
  const completeRes = completeConsultation('apt-1', mock, fixedNow)
  assert.equal(completeRes.ok, true)
  assert.equal(completeRes.data.appointment.status, 'COMPLETED')
  assert.equal(completeRes.data.token.status, 'COMPLETED')

  // Next waiting token must be TOK-102 (from seed), then TOK-103 (11:30) before TOK-104 (09:30 walk-in)
  assert.equal(getNextPatient('doc-1', today, mock)?.tokenNumber, 'TOK-102')
  const call102 = callNextPatient('doc-1', today, mock, fixedNow)
  assert.equal(call102.ok, true)
  assert.equal(call102.data.token.tokenNumber, 'TOK-102')

  assert.equal(startConsultation('apt-5', mock, fixedNow).ok, true)
  assert.equal(completeConsultation('apt-5', mock, fixedNow).ok, true)

  assert.equal(getNextPatient('doc-1', today, mock)?.tokenNumber, 'TOK-103')
  const call103 = callNextPatient('doc-1', today, mock, fixedNow)
  assert.equal(call103.ok, true)
  assert.equal(call103.data.token.tokenNumber, 'TOK-103')

  // Cancel waiting TOK-104 entry cleanly
  const cancel104 = cancelQueueEntry(walkIn104.data.appointment.id, mock, fixedNow)
  assert.equal(cancel104.ok, true)
  assert.equal(cancel104.data.appointment.status, 'CANCELLED')
  assert.equal(cancel104.data.token.status, 'CANCELLED')

  assert.equal(getQueueByDoctor('doc-1', today, mock).length, 4)
})
