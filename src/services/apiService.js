import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from './apiClient.js'
import { getCurrentUserId, setCurrentUserId } from './storageService.js'

export function deriveSchedulesFromDoctors(doctors = []) {
  if (!Array.isArray(doctors)) return []
  return doctors.flatMap((doctor) =>
    Array.isArray(doctor?.schedules) ? doctor.schedules : []
  )
}

export function normalizeBootstrapPayload(data = {}) {
  const users = Array.isArray(data.users) ? data.users : []
  const departments = Array.isArray(data.departments) ? data.departments : []
  const doctors = Array.isArray(data.doctors) ? data.doctors : []
  const patients = Array.isArray(data.patients) ? data.patients : []
  const appointments = Array.isArray(data.appointments) ? data.appointments : []
  const queueTokens = Array.isArray(data.queueTokens) ? data.queueTokens : []
  const notifications = Array.isArray(data.notifications) ? data.notifications : []

  return {
    users,
    departments,
    doctors,
    schedules: deriveSchedulesFromDoctors(doctors),
    patients,
    appointments,
    queueTokens,
    notifications,
  }
}

export function reconcileSessionUserId(users = []) {
  const storedId = getCurrentUserId()
  if (!storedId) return null
  const stillValid = users.some((user) => user.id === storedId && user.isActive)
  if (!stillValid) {
    setCurrentUserId(null)
    return null
  }
  return storedId
}

export function persistSessionUserId(userId) {
  return setCurrentUserId(userId)
}

async function wrapApiCall(requestFn) {
  try {
    const payload = await requestFn()
    return {
      ok: true,
      data: payload.data,
      warning: payload.warning ?? null,
      affectedAppointments: payload.affectedAppointments,
      modifiedCount: payload.modifiedCount,
      doctor: payload.doctor,
      token: payload.token,
      error: null,
      code: null,
      isNetworkError: false,
    }
  } catch (err) {
    if (err?.name === 'AbortError') {
      return {
        ok: false,
        aborted: true,
        error: 'Request cancelled.',
        code: 'ABORTED',
        isNetworkError: false,
      }
    }
    return {
      ok: false,
      data: null,
      error: err?.message || 'Unable to complete the requested operation.',
      code: err?.code || 'API_ERROR',
      isNetworkError: Boolean(err?.isNetworkError),
    }
  }
}

export async function fetchBootstrapApi(options) {
  const res = await wrapApiCall(() => apiGet('/api/bootstrap', options))
  if (!res.ok) return res
  const normalized = normalizeBootstrapPayload(res.data)
  return {
    ...res,
    data: {
      currentUserId: reconcileSessionUserId(normalized.users),
      ...normalized,
    },
  }
}

export async function resetDemoApi() {
  const res = await wrapApiCall(() => apiPost('/api/demo/reset'))
  if (!res.ok) return res
  const normalized = normalizeBootstrapPayload(res.data)
  return {
    ...res,
    data: {
      currentUserId: reconcileSessionUserId(normalized.users),
      ...normalized,
    },
  }
}

export function createAppointmentApi({ patientId, doctorId, date, time }) {
  return wrapApiCall(() =>
    apiPost('/api/appointments', { patientId, doctorId, date, time })
  )
}

export function cancelAppointmentApi(appointmentId) {
  return wrapApiCall(() =>
    apiPatch(`/api/appointments/${encodeURIComponent(appointmentId)}/cancel`)
  )
}

export function rescheduleAppointmentApi(appointmentId, { date, time }) {
  return wrapApiCall(() =>
    apiPatch(`/api/appointments/${encodeURIComponent(appointmentId)}/reschedule`, {
      date,
      time,
    })
  )
}

export function updateDoctorAvailabilityApi(doctorId, available) {
  return wrapApiCall(() =>
    apiPatch(`/api/doctors/${encodeURIComponent(doctorId)}/availability`, {
      available,
    })
  )
}

export function saveDoctorScheduleApi({ doctorId, date, availableSlots }) {
  return wrapApiCall(() =>
    apiPut(`/api/doctors/${encodeURIComponent(doctorId)}/schedule`, {
      date,
      availableSlots,
    })
  )
}

export function createDoctorApi(doctorData) {
  return wrapApiCall(() => apiPost('/api/doctors', doctorData))
}

export function updateDoctorApi(doctorId, updates) {
  return wrapApiCall(() =>
    apiPatch(`/api/doctors/${encodeURIComponent(doctorId)}`, updates)
  )
}

export function deleteDoctorApi(doctorId) {
  return wrapApiCall(() =>
    apiDelete(`/api/doctors/${encodeURIComponent(doctorId)}`)
  )
}

export function createDepartmentApi(deptData) {
  return wrapApiCall(() => apiPost('/api/departments', deptData))
}

export function updateDepartmentApi(deptId, updates) {
  return wrapApiCall(() =>
    apiPatch(`/api/departments/${encodeURIComponent(deptId)}`, updates)
  )
}

export function deleteDepartmentApi(deptId) {
  return wrapApiCall(() =>
    apiDelete(`/api/departments/${encodeURIComponent(deptId)}`)
  )
}

export function checkInAppointmentApi(appointmentId) {
  return wrapApiCall(() => apiPost('/api/queue/check-in', { appointmentId }))
}

export function registerWalkInApi(walkInData) {
  return wrapApiCall(() => apiPost('/api/queue/walk-in', walkInData))
}

export function callNextPatientApi(doctorId, queueDate) {
  return wrapApiCall(() => apiPost('/api/queue/call-next', { doctorId, queueDate }))
}

export function updateQueueTokenStatusApi(tokenId, status) {
  return wrapApiCall(() =>
    apiPatch(`/api/queue/tokens/${encodeURIComponent(tokenId)}/status`, { status })
  )
}

export function markNotificationReadApi(notificationId) {
  return wrapApiCall(() =>
    apiPatch(`/api/notifications/${encodeURIComponent(notificationId)}/read`)
  )
}

export function markAllNotificationsReadApi(userId) {
  return wrapApiCall(() =>
    apiPatch('/api/notifications/read-all', userId ? { userId } : {})
  )
}
