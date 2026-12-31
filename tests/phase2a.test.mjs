import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getAppointments,
  getAppointmentById,
  getPatientAppointments,
  getDoctorAppointments,
  createAppointment,
  cancelAppointment,
  rescheduleAppointment,
} from '../src/services/appointmentService.js'
import { createSeedData } from '../src/data/seedData.js'
import { initializeStorage, STORAGE_KEYS } from '../src/services/storageService.js'
import {
  getDepartments,
  getDoctorById,
  getDoctors,
  searchDoctors,
} from '../src/services/doctorService.js'
import {
  getPatientById,
  getPatientByUserId,
  getPatients,
} from '../src/services/patientService.js'
import {
  canModifyAppointment,
  checkBookingConflict,
  getSlotBreakdownForDoctor,
  isUpcomingAppointment,
} from '../src/utils/appointmentRules.js'
import {
  DEFAULT_CLINIC_SLOTS,
  getMaxBookingDateIso,
  getTodayIso,
  getUpcomingDates,
  isPastSlotOnDate,
} from '../src/utils/dateHelpers.js'
import {
  isValidDateIso,
  isValidTimeSlot,
  validateBookingInput,
  validateRescheduleInput,
} from '../src/utils/validation.js'

function createMockStorage() {
  const store = new Map()
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  }
}

test('dateHelpers: booking window and past slot cutoff on today', () => {
  const fixedNow = new Date(2026, 11, 31, 10, 15, 0) // 2026-12-31 10:15 local
  assert.equal(getTodayIso(fixedNow), '2026-12-31')
  assert.equal(getMaxBookingDateIso(fixedNow, 14), '2027-01-14')
  assert.equal(getUpcomingDates(fixedNow, 14).length, 15)

  assert.equal(isPastSlotOnDate('2026-12-31', '10:00', fixedNow), true)
  assert.equal(isPastSlotOnDate('2026-12-31', '10:15', fixedNow), true)
  assert.equal(isPastSlotOnDate('2026-12-31', '10:30', fixedNow), false)
  assert.equal(isPastSlotOnDate('2027-01-01', '09:00', fixedNow), false)
})

test('validation: validates dates, slots, booking, and reschedule inputs', () => {
  assert.equal(isValidDateIso('2026-12-31'), true)
  assert.equal(isValidDateIso('2026-02-31'), false)
  assert.equal(isValidDateIso('invalid'), false)
  assert.equal(isValidTimeSlot('09:30'), true)
  assert.equal(isValidTimeSlot('25:00'), false)

  assert.equal(
    validateBookingInput({
      patientId: 'pat-1',
      doctorId: 'doc-1',
      date: '2026-12-31',
      time: '11:00',
    }).ok,
    true
  )
  assert.equal(
    validateBookingInput({ patientId: '', doctorId: 'doc-1', date: '2026-12-31', time: '11:00' })
      .ok,
    false
  )
  assert.equal(
    validateRescheduleInput({ appointmentId: 'apt-1', date: '2026-12-31', time: '11:00' }).ok,
    true
  )
})

test('appointmentRules: explicit leave override availableSlots: [] stays strictly closed (0 slots)', () => {
  const fixedNow = new Date(2026, 11, 31, 8, 0, 0)
  const seed = createSeedData(fixedNow)
  const doc1 = seed.doctors.find((d) => d.id === 'doc-1')
  const leaveDate = '2027-01-03'

  const result = getSlotBreakdownForDoctor({
    doctor: doc1,
    date: leaveDate,
    schedules: [
      ...seed.schedules,
      {
        id: 'sched-leave',
        doctorId: 'doc-1',
        date: leaveDate,
        startTime: '09:00',
        endTime: '17:00',
        slotDuration: 30,
        availableSlots: [],
      },
    ],
    appointments: seed.appointments,
    now: fixedNow,
  })

  assert.equal(result.isClosedBySchedule, true)
  assert.deepEqual(result.availableSlots, [])
  assert.deepEqual(result.slots, [])
})

test('appointmentRules: non-empty schedule unions existing/cancelled bookings and disables past/unavailable', () => {
  const fixedNow = new Date(2026, 11, 31, 10, 10, 0)
  const seed = createSeedData(fixedNow)
  const doc2 = seed.doctors.find((d) => d.id === 'doc-2')
  const doc4 = seed.doctors.find((d) => d.id === 'doc-4')
  const tomorrow = '2027-01-01'

  // Simulate older Phase 1 schedule missing 11:00 while apt-2 is at 11:00
  const olderSchedule = {
    id: 'sched-4',
    doctorId: 'doc-2',
    date: tomorrow,
    startTime: '09:00',
    endTime: '13:00',
    slotDuration: 30,
    availableSlots: ['09:30', '10:00', '11:30'],
  }

  const beforeCancel = getSlotBreakdownForDoctor({
    doctor: doc2,
    date: tomorrow,
    schedules: [olderSchedule],
    appointments: seed.appointments,
    now: fixedNow,
  })
  const bookedSlot = beforeCancel.slots.find((s) => s.time === '11:00')
  assert.equal(bookedSlot?.status, 'booked')
  assert.equal(beforeCancel.availableSlots.includes('11:00'), false)

  // Cancelling apt-2 should make 11:00 open instead of disappearing
  const withCancelledApt2 = seed.appointments.map((a) =>
    a.id === 'apt-2' ? { ...a, status: 'CANCELLED' } : a
  )
  const afterCancel = getSlotBreakdownForDoctor({
    doctor: doc2,
    date: tomorrow,
    schedules: [olderSchedule],
    appointments: withCancelledApt2,
    now: fixedNow,
  })
  assert.equal(afterCancel.availableSlots.includes('11:00'), true)

  // Past slots on today are marked past for doc-1
  const doc1 = seed.doctors.find((d) => d.id === 'doc-1')
  const todayBreakdown = getSlotBreakdownForDoctor({
    doctor: doc1,
    date: '2026-12-31',
    schedules: seed.schedules,
    appointments: seed.appointments,
    now: fixedNow,
  })
  assert.equal(todayBreakdown.slots.find((s) => s.time === '09:00')?.status, 'past')

  // Unavailable doctor returns 0 open slots
  const unavailBreakdown = getSlotBreakdownForDoctor({
    doctor: doc4,
    date: tomorrow,
    schedules: seed.schedules,
    appointments: seed.appointments,
    now: fixedNow,
  })
  assert.deepEqual(unavailBreakdown.availableSlots, [])

  // Date without explicit schedule falls back to DEFAULT_CLINIC_SLOTS for available doctor
  const openFuture = getSlotBreakdownForDoctor({
    doctor: doc2,
    date: '2027-01-05',
    schedules: seed.schedules,
    appointments: seed.appointments,
    now: fixedNow,
  })
  assert.equal(openFuture.availableSlots.length, DEFAULT_CLINIC_SLOTS.length)
})

test('appointmentRules: conflict detection, reschedule exclusion, and status modification lock', () => {
  const fixedNow = new Date(2026, 11, 31, 8, 0, 0)
  const seed = createSeedData(fixedNow)
  const today = '2026-12-31'

  // Doctor slot already taken by apt-5 (doc-1 at 10:00 today)
  const docConflict = checkBookingConflict({
    patientId: 'pat-4',
    doctorId: 'doc-1',
    date: today,
    time: '10:00',
    appointments: seed.appointments,
  })
  assert.equal(docConflict.ok, false)

  // Patient pat-1 already has apt-1 at 09:30 today with doc-1; cannot double-book doc-2 at 09:30
  const patientConflict = checkBookingConflict({
    patientId: 'pat-1',
    doctorId: 'doc-2',
    date: today,
    time: '09:30',
    appointments: seed.appointments,
  })
  assert.equal(patientConflict.ok, false)

  // Reschedule excludes own ID cleanly
  const selfExcluded = checkBookingConflict({
    patientId: 'pat-1',
    doctorId: 'doc-2',
    date: '2027-01-01',
    time: '11:00',
    appointments: seed.appointments,
    excludeAppointmentId: 'apt-2',
  })
  assert.equal(selfExcluded.ok, true)

  assert.equal(canModifyAppointment({ status: 'BOOKED' }), true)
  assert.equal(canModifyAppointment({ status: 'WAITING' }), true)
  assert.equal(canModifyAppointment({ status: 'CALLED' }), true)
  assert.equal(canModifyAppointment({ status: 'IN_CONSULTATION' }), false)
  assert.equal(canModifyAppointment({ status: 'COMPLETED' }), false)
  assert.equal(canModifyAppointment({ status: 'CANCELLED' }), false)

  // Upcoming appointment filter excludes prior calendar days while keeping today's active visits
  assert.equal(isUpcomingAppointment({ status: 'WAITING', date: '2026-12-30' }, today), false)
  assert.equal(isUpcomingAppointment({ status: 'IN_CONSULTATION', date: today }, today), true)
  assert.equal(isUpcomingAppointment({ status: 'COMPLETED', date: today }, today), false)
  assert.equal(isUpcomingAppointment({ status: 'BOOKED', date: '2027-01-01' }, today), true)
})

test('doctorService and patientService: search, filter, sort, and lookup via storageService', () => {
  const mock = createMockStorage()
  initializeStorage(mock)

  assert.equal(getDoctors(mock).length, 5)
  assert.equal(getDepartments(mock).length, 5)
  assert.equal(getDoctorById('doc-1', mock)?.name, 'Dr. Aarav Mehta')
  assert.equal(getPatients(mock).length, 5)
  assert.equal(getPatientById('pat-1', mock)?.name, 'Priya Nair')
  assert.equal(getPatientByUserId('user-patient-1', mock)?.id, 'pat-1')
  assert.equal(getPatientByUserId('missing', mock), null)

  const cardio = searchDoctors({ query: 'mehta', departmentId: 'dept-cardiology' }, mock)
  assert.equal(cardio.length, 1)
  assert.equal(cardio[0].id, 'doc-1')

  const availableOnly = searchDoctors({ availableOnly: true }, mock)
  assert.equal(availableOnly.some((d) => d.id === 'doc-4'), false)

  const sortedByFeeAsc = searchDoctors({ sortBy: 'fee-asc' }, mock)
  assert.equal(sortedByFeeAsc[0].consultationFee, 55)

  const sortedByExpDesc = searchDoctors({ sortBy: 'experience-desc' }, mock)
  assert.equal(sortedByExpDesc[0].id, 'doc-3')

  // Verify storageService key wasn't bypassed
  assert.ok(mock.getItem(STORAGE_KEYS.DOCTORS))
})

test('appointmentService: createAppointment validates rules, blocks duplicates, and notifies registered patients only', () => {
  const fixedNow = new Date(2026, 11, 31, 8, 0, 0)
  const mock = createMockStorage()
  initializeStorage(mock)
  const seed = createSeedData(fixedNow)
  mock.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(seed.schedules))
  mock.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(seed.appointments))
  mock.setItem(STORAGE_KEYS.QUEUE_TOKENS, JSON.stringify(seed.queueTokens))
  mock.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(seed.notifications))

  const today = '2026-12-31'
  const tomorrow = '2027-01-01'

  // Valid booking for pat-1 with doc-1 tomorrow at 09:30
  const created = createAppointment(
    { patientId: 'pat-1', doctorId: 'doc-1', date: tomorrow, time: '09:30' },
    mock,
    fixedNow
  )
  assert.equal(created.ok, true)
  assert.equal(created.data.status, 'BOOKED')
  assert.equal(created.data.tokenId, null)
  assert.equal(created.notifications.length, seed.notifications.length + 1)
  assert.equal(getAppointmentById(created.data.id, mock)?.time, '09:30')
  assert.equal(getPatientAppointments('pat-1', mock).length, 5)
  assert.equal(getDoctorAppointments('doc-1', tomorrow, mock).length, 1)

  // Duplicate doctor slot blocked (pat-2 trying doc-1 tomorrow 09:30)
  const docDup = createAppointment(
    { patientId: 'pat-2', doctorId: 'doc-1', date: tomorrow, time: '09:30' },
    mock,
    fixedNow
  )
  assert.equal(docDup.ok, false)

  // Patient double-booking blocked (pat-1 trying doc-2 tomorrow 09:30)
  const patDup = createAppointment(
    { patientId: 'pat-1', doctorId: 'doc-2', date: tomorrow, time: '09:30' },
    mock,
    fixedNow
  )
  assert.equal(patDup.ok, false)

  // Unavailable doctor blocked (doc-4)
  const unavail = createAppointment(
    { patientId: 'pat-1', doctorId: 'doc-4', date: tomorrow, time: '10:00' },
    mock,
    fixedNow
  )
  assert.equal(unavail.ok, false)

  // Explicit leave availableSlots: [] blocked
  const leaveDate = '2027-01-04'
  mock.setItem(
    STORAGE_KEYS.SCHEDULES,
    JSON.stringify([
      ...seed.schedules,
      {
        id: 'sched-leave-2',
        doctorId: 'doc-1',
        date: leaveDate,
        startTime: '09:00',
        endTime: '17:00',
        slotDuration: 30,
        availableSlots: [],
      },
    ])
  )
  const leaveRes = createAppointment(
    { patientId: 'pat-2', doctorId: 'doc-1', date: leaveDate, time: '10:00' },
    mock,
    fixedNow
  )
  assert.equal(leaveRes.ok, false)

  // Past slot blocked on today
  const lateNow = new Date(2026, 11, 31, 11, 30, 0)
  const pastRes = createAppointment(
    { patientId: 'pat-2', doctorId: 'doc-1', date: today, time: '09:00' },
    mock,
    lateNow
  )
  assert.equal(pastRes.ok, false)

  // Walk-in patient (pat-3, userId: '') skips notification cleanly
  const prevNotifCount = created.notifications.length
  const walkinBooking = createAppointment(
    { patientId: 'pat-3', doctorId: 'doc-5', date: tomorrow, time: '14:00' },
    mock,
    fixedNow
  )
  assert.equal(walkinBooking.ok, true)
  assert.equal(walkinBooking.notifications.length, prevNotifCount)
})

test('appointmentService: cancelAppointment and rescheduleAppointment enforce locks, sync queueTokens, and handle partial errors', () => {
  const fixedNow = new Date(2026, 11, 31, 8, 0, 0)
  const mock = createMockStorage()
  initializeStorage(mock)
  const seed = createSeedData(fixedNow)
  mock.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(seed.schedules))
  mock.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(seed.appointments))
  mock.setItem(STORAGE_KEYS.QUEUE_TOKENS, JSON.stringify(seed.queueTokens))
  mock.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(seed.notifications))

  // Locked statuses cannot cancel or reschedule
  assert.equal(cancelAppointment('apt-1', mock).ok, false) // IN_CONSULTATION
  assert.equal(cancelAppointment('apt-3', mock).ok, false) // COMPLETED
  assert.equal(cancelAppointment('apt-4', mock).ok, false) // CANCELLED
  assert.equal(
    rescheduleAppointment('apt-1', { date: '2027-01-02', time: '10:00' }, mock, fixedNow).ok,
    false
  )

  // Cancelling WAITING apt-5 syncs linked tok-2 to CANCELLED
  const cancelWaiting = cancelAppointment('apt-5', mock)
  assert.equal(cancelWaiting.ok, true)
  assert.equal(cancelWaiting.data.status, 'CANCELLED')
  const syncedTok2 = cancelWaiting.queueTokens.find((t) => t.id === 'tok-2')
  assert.equal(syncedTok2?.status, 'CANCELLED')

  // Rescheduling CALLED apt-7 syncs linked tok-3 to CANCELLED and resets status to BOOKED + tokenId null
  const reschedCalled = rescheduleAppointment(
    'apt-7',
    { date: '2027-01-01', time: '10:00' },
    mock,
    fixedNow
  )
  assert.equal(reschedCalled.ok, true)
  assert.equal(reschedCalled.data.status, 'BOOKED')
  assert.equal(reschedCalled.data.tokenId, null)
  assert.equal(
    reschedCalled.queueTokens.find((t) => t.id === 'tok-3')?.status,
    'CANCELLED'
  )

  // Reschedule apt-2 (doc-2 tomorrow 11:00 -> 11:30)
  const reschedApt2 = rescheduleAppointment(
    'apt-2',
    { date: '2027-01-01', time: '11:30' },
    mock,
    fixedNow
  )
  assert.equal(reschedApt2.ok, true)
  assert.equal(reschedApt2.data.time, '11:30')

  // Quota error on appointment write fails cleanly without corrupting stored appointments
  const countBeforeQuota = getAppointments(mock).length
  const quotaAppointmentsMock = {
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
  const failCreate = createAppointment(
    { patientId: 'pat-1', doctorId: 'doc-5', date: '2027-01-02', time: '15:00' },
    quotaAppointmentsMock,
    fixedNow
  )
  assert.equal(failCreate.ok, false)
  assert.equal(getAppointments(mock).length, countBeforeQuota)

  // Partial write: appointment write succeeds, only notification write fails -> ok: true + warning
  const quotaNotifMock = {
    getItem: (k) => mock.getItem(k),
    setItem: (k, v) => {
      if (k === STORAGE_KEYS.NOTIFICATIONS) {
        const e = new Error('Quota')
        e.name = 'QuotaExceededError'
        throw e
      }
      mock.setItem(k, v)
    },
  }
  const partialRes = createAppointment(
    { patientId: 'pat-1', doctorId: 'doc-5', date: '2027-01-02', time: '15:00' },
    quotaNotifMock,
    fixedNow
  )
  assert.equal(partialRes.ok, true)
  assert.ok(partialRes.warning)
  assert.equal(getAppointments(mock).length, countBeforeQuota + 1)
})

test('appointmentService: token/appointment rollback and retry recovery on cancel and reschedule', () => {
  const fixedNow = new Date(2026, 11, 31, 8, 0, 0)
  const mock = createMockStorage()
  initializeStorage(mock)
  const seed = createSeedData(fixedNow)
  mock.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(seed.schedules))
  mock.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(seed.appointments))
  mock.setItem(STORAGE_KEYS.QUEUE_TOKENS, JSON.stringify(seed.queueTokens))
  mock.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(seed.notifications))

  // 1. Token write failure during cancel leaves apt-5 WAITING with tok-2 intact; retry succeeds
  let failTokenOnce = true
  const failTokenStorage = {
    getItem: (k) => mock.getItem(k),
    setItem: (k, v) => {
      if (k === STORAGE_KEYS.QUEUE_TOKENS && failTokenOnce) {
        const e = new Error('Quota')
        e.name = 'QuotaExceededError'
        throw e
      }
      mock.setItem(k, v)
    },
  }
  const cancelTokenFail = cancelAppointment('apt-5', failTokenStorage, fixedNow)
  assert.equal(cancelTokenFail.ok, false)
  assert.equal(getAppointmentById('apt-5', mock)?.status, 'WAITING')
  assert.equal(getAppointmentById('apt-5', mock)?.tokenId, 'tok-2')

  // 2. Appointment write failure AFTER token write succeeds during cancel rolls back tok-2; retry succeeds
  failTokenOnce = false
  let failCancelAppt = true
  const failCancelApptStorage = {
    getItem: (k) => mock.getItem(k),
    setItem: (k, v) => {
      if (k === STORAGE_KEYS.APPOINTMENTS && failCancelAppt) {
        const e = new Error('Quota')
        e.name = 'QuotaExceededError'
        throw e
      }
      mock.setItem(k, v)
    },
  }
  const cancelApptFail = cancelAppointment('apt-5', failCancelApptStorage, fixedNow)
  assert.equal(cancelApptFail.ok, false)
  assert.equal(getAppointmentById('apt-5', mock)?.status, 'WAITING')
  assert.equal(getAppointmentById('apt-5', mock)?.tokenId, 'tok-2')
  assert.equal(
    JSON.parse(mock.getItem(STORAGE_KEYS.QUEUE_TOKENS)).find((t) => t.id === 'tok-2')?.status,
    'WAITING'
  )

  failCancelAppt = false
  const cancelRetry = cancelAppointment('apt-5', failCancelApptStorage, fixedNow)
  assert.equal(cancelRetry.ok, true)
  assert.equal(getAppointmentById('apt-5', mock)?.status, 'CANCELLED')
  assert.equal(
    JSON.parse(mock.getItem(STORAGE_KEYS.QUEUE_TOKENS)).find((t) => t.id === 'tok-2')?.status,
    'CANCELLED'
  )

  // 3. Token write failure during reschedule leaves apt-7 CALLED with tok-3 intact
  const failReschedTokenStorage = {
    getItem: (k) => mock.getItem(k),
    setItem: (k, v) => {
      if (k === STORAGE_KEYS.QUEUE_TOKENS) {
        const e = new Error('Quota')
        e.name = 'QuotaExceededError'
        throw e
      }
      mock.setItem(k, v)
    },
  }
  const reschedTokenFail = rescheduleAppointment(
    'apt-7',
    { date: '2027-01-01', time: '10:00' },
    failReschedTokenStorage,
    fixedNow
  )
  assert.equal(reschedTokenFail.ok, false)
  assert.equal(getAppointmentById('apt-7', mock)?.status, 'CALLED')
  assert.equal(getAppointmentById('apt-7', mock)?.tokenId, 'tok-3')

  // 4. Appointment write failure AFTER token write succeeds rolls back tok-3 to CALLED; retry succeeds
  let failApptWrite = true
  const failApptAfterTokenStorage = {
    getItem: (k) => mock.getItem(k),
    setItem: (k, v) => {
      if (k === STORAGE_KEYS.APPOINTMENTS && failApptWrite) {
        const e = new Error('Quota')
        e.name = 'QuotaExceededError'
        throw e
      }
      mock.setItem(k, v)
    },
  }
  const apptFailAfterToken = rescheduleAppointment(
    'apt-7',
    { date: '2027-01-01', time: '10:00' },
    failApptAfterTokenStorage,
    fixedNow
  )
  assert.equal(apptFailAfterToken.ok, false)
  assert.equal(getAppointmentById('apt-7', mock)?.status, 'CALLED')
  assert.equal(getAppointmentById('apt-7', mock)?.tokenId, 'tok-3')
  assert.equal(
    JSON.parse(mock.getItem(STORAGE_KEYS.QUEUE_TOKENS)).find((t) => t.id === 'tok-3')?.status,
    'CALLED'
  )

  // Retry succeeds cleanly and cancels tok-3 while rescheduling apt-7
  failApptWrite = false
  const reschedRetry = rescheduleAppointment(
    'apt-7',
    { date: '2027-01-01', time: '10:00' },
    failApptAfterTokenStorage,
    fixedNow
  )
  assert.equal(reschedRetry.ok, true)
  assert.equal(getAppointmentById('apt-7', mock)?.status, 'BOOKED')
  assert.equal(getAppointmentById('apt-7', mock)?.tokenId, null)
  assert.equal(
    JSON.parse(mock.getItem(STORAGE_KEYS.QUEUE_TOKENS)).find((t) => t.id === 'tok-3')?.status,
    'CANCELLED'
  )

  // 5. Per-record rollback preserves another token added/updated concurrently in queue_tokens
  const mockConcurrent = createMockStorage()
  initializeStorage(mockConcurrent)
  mockConcurrent.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(seed.schedules))
  mockConcurrent.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(seed.appointments))
  mockConcurrent.setItem(STORAGE_KEYS.QUEUE_TOKENS, JSON.stringify(seed.queueTokens))

  const concurrentRollbackStorage = {
    getItem: (k) => mockConcurrent.getItem(k),
    setItem: (k, v) => {
      if (k === STORAGE_KEYS.APPOINTMENTS) {
        // Simulate another token added concurrently before appointment save fails
        const latestTokens = JSON.parse(mockConcurrent.getItem(STORAGE_KEYS.QUEUE_TOKENS))
        mockConcurrent.setItem(
          STORAGE_KEYS.QUEUE_TOKENS,
          JSON.stringify([
            ...latestTokens,
            {
              id: 'tok-concurrent',
              appointmentId: 'apt-6',
              doctorId: 'doc-1',
              patientId: 'pat-2',
              tokenNumber: 'TOK-103',
              queueDate: '2026-12-31',
              status: 'WAITING',
              createdAt: fixedNow.toISOString(),
            },
          ])
        )
        const e = new Error('Quota')
        e.name = 'QuotaExceededError'
        throw e
      }
      mockConcurrent.setItem(k, v)
    },
  }
  const concurrentFail = cancelAppointment('apt-5', concurrentRollbackStorage, fixedNow)
  assert.equal(concurrentFail.ok, false)
  assert.equal(concurrentFail.partialWrite, undefined)
  const tokensAfterPerRecordRollback = JSON.parse(
    mockConcurrent.getItem(STORAGE_KEYS.QUEUE_TOKENS)
  )
  assert.equal(
    tokensAfterPerRecordRollback.find((t) => t.id === 'tok-2')?.status,
    'WAITING'
  )
  assert.equal(
    tokensAfterPerRecordRollback.find((t) => t.id === 'tok-concurrent')?.status,
    'WAITING'
  )

  // 6. Both appointment write AND rollback fail -> explicit partialWrite error/warning, retry finishes cleanly
  const mockDoubleFail = createMockStorage()
  initializeStorage(mockDoubleFail)
  mockDoubleFail.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(seed.schedules))
  mockDoubleFail.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(seed.appointments))
  mockDoubleFail.setItem(STORAGE_KEYS.QUEUE_TOKENS, JSON.stringify(seed.queueTokens))

  let tokenWritesCount = 0
  let doubleFailActive = true
  const doubleFailStorage = {
    getItem: (k) => mockDoubleFail.getItem(k),
    setItem: (k, v) => {
      if (doubleFailActive && k === STORAGE_KEYS.QUEUE_TOKENS) {
        tokenWritesCount += 1
        // Allow initial token cancel write (#1), fail rollback write (#2)
        if (tokenWritesCount >= 2) {
          const e = new Error('Rollback quota')
          e.name = 'QuotaExceededError'
          throw e
        }
      }
      if (doubleFailActive && k === STORAGE_KEYS.APPOINTMENTS) {
        const e = new Error('Appt quota')
        e.name = 'QuotaExceededError'
        throw e
      }
      mockDoubleFail.setItem(k, v)
    },
  }
  const doubleFailRes = rescheduleAppointment(
    'apt-7',
    { date: '2027-01-01', time: '10:00' },
    doubleFailStorage,
    fixedNow
  )
  assert.equal(doubleFailRes.ok, false)
  assert.equal(doubleFailRes.partialWrite, true)
  assert.ok(doubleFailRes.rollbackError)
  assert.ok(doubleFailRes.warning && doubleFailRes.warning.includes('CANCELLED'))
  assert.equal(getAppointmentById('apt-7', mockDoubleFail)?.status, 'CALLED')
  assert.equal(getAppointmentById('apt-7', mockDoubleFail)?.tokenId, 'tok-3')
  assert.equal(
    JSON.parse(mockDoubleFail.getItem(STORAGE_KEYS.QUEUE_TOKENS)).find((t) => t.id === 'tok-3')
      ?.status,
    'CANCELLED'
  )

  // Retry succeeds idempotently and finishes the appointment reschedule
  doubleFailActive = false
  const retryAfterDoubleFail = rescheduleAppointment(
    'apt-7',
    { date: '2027-01-01', time: '10:00' },
    doubleFailStorage,
    fixedNow
  )
  assert.equal(retryAfterDoubleFail.ok, true)
  assert.equal(getAppointmentById('apt-7', mockDoubleFail)?.status, 'BOOKED')
  assert.equal(getAppointmentById('apt-7', mockDoubleFail)?.tokenId, null)
  assert.equal(
    JSON.parse(mockDoubleFail.getItem(STORAGE_KEYS.QUEUE_TOKENS)).find((t) => t.id === 'tok-3')
      ?.status,
    'CANCELLED'
  )
})
