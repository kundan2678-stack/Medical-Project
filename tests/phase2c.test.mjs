import assert from 'node:assert/strict'
import test from 'node:test'
import { createSeedData } from '../src/data/seedData.js'
import {
  createDepartment,
  deleteDepartment,
  getDepartments,
  updateDepartment,
} from '../src/services/departmentService.js'
import {
  createDoctor,
  deleteDoctor,
  getDoctors,
  updateDoctor,
} from '../src/services/doctorService.js'
import { initializeStorage, STORAGE_KEYS } from '../src/services/storageService.js'
import {
  computeClinicAnalytics,
  filterAppointmentsByRange,
} from '../src/utils/analyticsRules.js'

function createMockStorage() {
  const store = new Map()
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  }
}

test('analyticsRules: handles empty datasets cleanly without NaN', () => {
  const empty = computeClinicAnalytics({
    appointments: [],
    queueTokens: [],
    doctors: [],
    departments: [],
    patients: [],
    todayIso: '2026-12-31',
    range: 'all',
  })

  assert.equal(empty.summary.totalAppointments, 0)
  assert.equal(empty.summary.completionRate, 0)
  assert.equal(empty.summary.cancellationRate, 0)
  assert.equal(empty.dailyTrend.length, 7)
  assert.equal(empty.statusBreakdown.length, 6)
  assert.equal(empty.visitTypeComparison.scheduledPct, 0)
  assert.equal(empty.visitTypeComparison.walkInPct, 0)
})

test('analyticsRules: computes mixed statuses, walk-in vs scheduled, department share, and date ranges', () => {
  const fixedNow = new Date(2026, 11, 31, 10, 0, 0)
  const seed = createSeedData(fixedNow)
  const today = '2026-12-31'

  const mixedAppointments = [
    ...seed.appointments,
    {
      id: 'apt-walkin-test',
      patientId: 'pat-4',
      doctorId: 'doc-1',
      departmentId: 'dept-cardiology',
      date: today,
      time: '10:15',
      isWalkIn: true,
      status: 'COMPLETED',
      tokenId: null,
      createdAt: fixedNow.toISOString(),
      updatedAt: fixedNow.toISOString(),
    },
  ]

  const allStats = computeClinicAnalytics({
    appointments: mixedAppointments,
    queueTokens: seed.queueTokens,
    doctors: seed.doctors,
    departments: seed.departments,
    patients: seed.patients,
    todayIso: today,
    range: 'all',
  })

  assert.equal(allStats.summary.totalAppointments, 9)
  assert.equal(allStats.summary.todayAppointments, 6)
  assert.equal(allStats.summary.completedCount, 2)
  assert.equal(allStats.summary.cancelledCount, 1)
  assert.equal(allStats.visitTypeComparison.walkInCount, 1)
  assert.equal(allStats.visitTypeComparison.scheduledCount, 8)
  assert.equal(allStats.visitTypeComparison.completedWalkIn, 1)

  const cardioDept = allStats.departmentBreakdown.find((d) => d.id === 'dept-cardiology')
  assert.equal(cardioDept?.appointmentCount, 5)
  assert.equal(cardioDept?.doctorCount, 1)

  const todayOnly = filterAppointmentsByRange(mixedAppointments, 'today', today)
  assert.equal(todayOnly.length, 6)

  const sevenDays = filterAppointmentsByRange(mixedAppointments, '7d', today)
  // Excludes tomorrow's apt-2 (2027-01-01), includes today/yesterday/twoDaysAgo
  assert.equal(sevenDays.length, 8)
})

test('departmentService: CRUD, duplicate prevention, safe delete guard, and read-failure safety', () => {
  const mock = createMockStorage()
  initializeStorage(mock)

  // Duplicate department name rejected (case-insensitive)
  const dupDept = createDepartment(
    { name: '  cardiology ', description: 'Duplicate check' },
    mock
  )
  assert.equal(dupDept.ok, false)

  // Create new empty department succeeds
  const created = createDepartment(
    { name: 'Neurology', description: 'Brain and nervous system care.' },
    mock
  )
  assert.equal(created.ok, true)
  assert.equal(getDepartments(mock).length, 6)

  // Update department succeeds and warns if deactivating while doctors are assigned
  const deactWarn = updateDepartment(
    'dept-cardiology',
    {
      name: 'Cardiology',
      description: 'Updated heart care.',
      isActive: false,
    },
    mock
  )
  assert.equal(deactWarn.ok, true)
  assert.ok(deactWarn.warning)

  // Blocking delete when doctors are still assigned
  const blockedDelete = deleteDepartment('dept-cardiology', mock)
  assert.equal(blockedDelete.ok, false)
  assert.ok(blockedDelete.error.includes('assigned'))

  // Deleting empty department (Neurology) succeeds
  const okDelete = deleteDepartment(created.data.id, mock)
  assert.equal(okDelete.ok, true)
  assert.equal(getDepartments(mock).length, 5)

  // Storage read failure returns { ok: false } without wiping data
  const brokenReadMock = {
    getItem: () => {
      throw new Error('Blocked')
    },
    setItem: (k, v) => mock.setItem(k, v),
  }
  const failCreate = createDepartment(
    { name: 'Oncology', description: 'Cancer care.' },
    brokenReadMock
  )
  assert.equal(failCreate.ok, false)
  assert.equal(getDepartments(mock).length, 5)
})

test('doctorService Admin CRUD: create/edit, email uniqueness, non-destructive disable warning, and safe delete guard', () => {
  const fixedNow = new Date(2026, 11, 31, 9, 0, 0)
  const mock = createMockStorage()
  initializeStorage(mock)
  const seed = createSeedData(fixedNow)
  mock.setItem(STORAGE_KEYS.USERS, JSON.stringify(seed.users))
  mock.setItem(STORAGE_KEYS.DOCTORS, JSON.stringify(seed.doctors))
  mock.setItem(STORAGE_KEYS.DEPARTMENTS, JSON.stringify(seed.departments))
  mock.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(seed.schedules))
  mock.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(seed.appointments))

  // Duplicate email rejected
  const dupDoc = createDoctor(
    {
      name: 'Dr. Clone',
      email: 'AARAV.MEHTA@demo.mediqueue.local',
      specialty: 'Cardiology',
      experience: 5,
      consultationFee: 75,
      departmentId: 'dept-cardiology',
    },
    mock,
    fixedNow
  )
  assert.equal(dupDoc.ok, false)

  // Invalid department rejected
  const badDept = createDoctor(
    {
      name: 'Dr. Priya Sen',
      email: 'priya.sen@demo.mediqueue.local',
      specialty: 'Neurology',
      experience: 6,
      consultationFee: 85,
      departmentId: 'dept-missing',
    },
    mock,
    fixedNow
  )
  assert.equal(badDept.ok, false)

  // Valid doctor creation succeeds
  const created = createDoctor(
    {
      name: 'Dr. Priya Sen',
      email: 'priya.sen@demo.mediqueue.local',
      specialty: 'General Medicine',
      experience: 6,
      consultationFee: 60,
      departmentId: 'dept-general',
    },
    mock,
    fixedNow
  )
  assert.equal(created.ok, true)
  assert.equal(getDoctors(mock).length, 6)

  // Updating doc-1 to available: false surfaces non-destructive active appointment warning
  const editWarn = updateDoctor(
    'doc-1',
    {
      name: 'Dr. Aarav Mehta',
      email: 'aarav.mehta@demo.mediqueue.local',
      specialty: 'Cardiology',
      experience: 13,
      consultationFee: 85,
      departmentId: 'dept-cardiology',
      available: false,
    },
    mock,
    fixedNow
  )
  assert.equal(editWarn.ok, true)
  assert.ok(editWarn.affectedAppointments.length >= 3)
  assert.ok(editWarn.warning)

  // Blocking delete when doctor has active/linked appointments
  const blockedDelete = deleteDoctor('doc-1', mock)
  assert.equal(blockedDelete.ok, false)
  assert.ok(blockedDelete.error.includes('active'))

  // Deleting newly created doctor with 0 appointments succeeds
  const okDelete = deleteDoctor(created.data.id, mock)
  assert.equal(okDelete.ok, true)
  assert.equal(getDoctors(mock).length, 5)

  // Storage read failure returns { ok: false } without wiping doctors
  const brokenReadMock = {
    getItem: () => {
      throw new Error('Blocked')
    },
    setItem: (k, v) => mock.setItem(k, v),
  }
  const failDocCreate = createDoctor(
    {
      name: 'Dr. Safe Fail',
      email: 'safe.fail@demo.mediqueue.local',
      specialty: 'Cardiology',
      experience: 4,
      consultationFee: 70,
      departmentId: 'dept-cardiology',
    },
    brokenReadMock,
    fixedNow
  )
  assert.equal(failDocCreate.ok, false)
  assert.equal(getDoctors(mock).length, 5)

  // Updating doctor email syncs linked user in mediqueue:v1:users and preserves lookup
  const conflictWithAdminCreate = createDoctor(
    {
      name: 'Dr. Duplicate Admin',
      email: 'jordan.brooks@demo.mediqueue.local',
      specialty: 'General Medicine',
      experience: 5,
      consultationFee: 60,
      departmentId: 'dept-1',
    },
    mock,
    fixedNow
  )
  assert.equal(conflictWithAdminCreate.ok, false)

  const conflictWithAdmin = updateDoctor(
    'doc-1',
    { email: 'jordan.brooks@demo.mediqueue.local' },
    mock,
    fixedNow
  )
  assert.equal(conflictWithAdmin.ok, false)

  const conflictWithPatientUnlinked = updateDoctor(
    'doc-3',
    { email: 'priya.nair@demo.mediqueue.local' },
    mock,
    fixedNow
  )
  assert.equal(conflictWithPatientUnlinked.ok, false)

  const syncEmailRes = updateDoctor(
    'doc-1',
    { email: 'aarav.new@demo.mediqueue.local' },
    mock,
    fixedNow
  )
  assert.equal(syncEmailRes.ok, true)
  assert.equal(syncEmailRes.data.email, 'aarav.new@demo.mediqueue.local')
  const syncedUser = syncEmailRes.users.find((u) => u.id === 'user-doctor-1')
  assert.equal(syncedUser?.email, 'aarav.new@demo.mediqueue.local')
  assert.equal(syncedUser?.doctorId, 'doc-1')
  assert.equal(
    getDoctors(mock).find((d) => d.id === syncedUser.doctorId)?.id,
    'doc-1'
  )

  // If doctors write fails after users update, user email rolls back cleanly
  const failDoctorWriteStorage = {
    getItem: (k) => mock.getItem(k),
    setItem: (k, v) => {
      if (k === STORAGE_KEYS.DOCTORS) {
        const e = new Error('Quota')
        e.name = 'QuotaExceededError'
        throw e
      }
      mock.setItem(k, v)
    },
  }
  const rollbackUserRes = updateDoctor(
    'doc-1',
    { email: 'rollback.test@demo.mediqueue.local' },
    failDoctorWriteStorage,
    fixedNow
  )
  assert.equal(rollbackUserRes.ok, false)
  assert.equal(
    JSON.parse(mock.getItem(STORAGE_KEYS.USERS)).find((u) => u.id === 'user-doctor-1')?.email,
    'aarav.new@demo.mediqueue.local'
  )

  // If doctors write AND rollback write both fail, retry recovers cleanly via doctorId
  let userWriteAttempts = 0
  const failDoctorsAndRollbackWriteStorage = {
    getItem: (k) => mock.getItem(k),
    setItem: (k, v) => {
      if (k === STORAGE_KEYS.DOCTORS) {
        const e = new Error('Quota')
        e.name = 'QuotaExceededError'
        throw e
      }
      if (k === STORAGE_KEYS.USERS) {
        userWriteAttempts += 1
        if (userWriteAttempts === 2) {
          const e = new Error('RollbackQuota')
          e.name = 'QuotaExceededError'
          throw e
        }
      }
      mock.setItem(k, v)
    },
  }
  const partialRetryPrep = updateDoctor(
    'doc-1',
    { email: 'retry.recover@demo.mediqueue.local' },
    failDoctorsAndRollbackWriteStorage,
    fixedNow
  )
  assert.equal(partialRetryPrep.ok, false)
  assert.equal(partialRetryPrep.partialWrite, true)
  assert.ok(partialRetryPrep.rollbackError)
  assert.equal(
    partialRetryPrep.users.find((u) => u.id === 'user-doctor-1')?.email,
    'retry.recover@demo.mediqueue.local'
  )

  const retryRecovery = updateDoctor(
    'doc-1',
    { email: 'retry.recover@demo.mediqueue.local' },
    mock,
    fixedNow
  )
  assert.equal(retryRecovery.ok, true)
  assert.equal(retryRecovery.data.email, 'retry.recover@demo.mediqueue.local')
  assert.equal(
    JSON.parse(mock.getItem(STORAGE_KEYS.USERS)).find((u) => u.id === 'user-doctor-1')?.email,
    'retry.recover@demo.mediqueue.local'
  )

  // If doctors write fails AND rollback read fails, return partialWrite with users: nextUsers
  let userReadsAfterFirstWrite = 0
  let usersWrittenBeforeRollback = false
  const failRollbackReadStorage = {
    getItem: (k) => {
      if (k === STORAGE_KEYS.USERS && usersWrittenBeforeRollback) {
        userReadsAfterFirstWrite += 1
        if (userReadsAfterFirstWrite >= 1) {
          return '{corrupted-json'
        }
      }
      return mock.getItem(k)
    },
    setItem: (k, v) => {
      if (k === STORAGE_KEYS.USERS) {
        usersWrittenBeforeRollback = true
      }
      if (k === STORAGE_KEYS.DOCTORS) {
        const e = new Error('Quota')
        e.name = 'QuotaExceededError'
        throw e
      }
      mock.setItem(k, v)
    },
  }
  const rollbackReadFailRes = updateDoctor(
    'doc-1',
    { email: 'rollback.readfail@demo.mediqueue.local' },
    failRollbackReadStorage,
    fixedNow
  )
  assert.equal(rollbackReadFailRes.ok, false)
  assert.equal(rollbackReadFailRes.partialWrite, true)
  assert.ok(rollbackReadFailRes.rollbackError)
  assert.equal(
    rollbackReadFailRes.users?.find((u) => u.id === 'user-doctor-1')?.email,
    'rollback.readfail@demo.mediqueue.local'
  )
})
