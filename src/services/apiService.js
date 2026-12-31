import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from './apiClient.js'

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
  const occupiedSlots = Array.isArray(data.occupiedSlots)
    ? data.occupiedSlots
    : appointments
  const queueTokens = Array.isArray(data.queueTokens) ? data.queueTokens : []
  const notifications = Array.isArray(data.notifications) ? data.notifications : []
  const settings = data.settings && typeof data.settings === 'object' ? data.settings : null

  return {
    settings,
    users,
    departments,
    doctors,
    schedules: deriveSchedulesFromDoctors(doctors),
    patients,
    appointments,
    occupiedSlots,
    queueTokens,
    notifications,
  }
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
      status: 200,
      isNetworkError: false,
    }
  } catch (err) {
    if (err?.name === 'AbortError') {
      return {
        ok: false,
        aborted: true,
        error: 'Request cancelled.',
        code: 'ABORTED',
        status: 0,
        isNetworkError: false,
      }
    }
    return {
      ok: false,
      data: null,
      error: err?.message || 'Unable to complete the requested operation.',
      fieldErrors: err?.fieldErrors ?? err?.payload?.fieldErrors ?? null,
      code: err?.code || 'API_ERROR',
      status: err?.status ?? 0,
      isNetworkError: Boolean(err?.isNetworkError),
    }
  }
}

export function fetchPublicSettingsApi(options) {
  return wrapApiCall(() =>
    apiGet('/api/settings/public', { ...options, skipAuth: true })
  )
}

export async function fetchPublicDirectoryApi(options) {
  try {
    const [doctorsRes, deptsRes] = await Promise.all([
      apiGet('/api/doctors', { ...options, skipAuth: true }),
      apiGet('/api/departments', { ...options, skipAuth: true }),
    ])
    const doctors = Array.isArray(doctorsRes.data) ? doctorsRes.data : []
    const departments = Array.isArray(deptsRes.data) ? deptsRes.data : []
    return {
      ok: true,
      data: {
        doctors,
        departments,
        schedules: deriveSchedulesFromDoctors(doctors),
      },
      error: null,
      isNetworkError: false,
    }
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, aborted: true, error: 'Request cancelled.' }
    }
    return {
      ok: false,
      data: null,
      error: err?.message || 'Unable to load clinic directory.',
      isNetworkError: Boolean(err?.isNetworkError),
    }
  }
}

export function loginApi({ email, password }) {
  return wrapApiCall(() =>
    apiPost(
      '/api/auth/login',
      { email, password },
      { skipAuth: true, skipUnauthorizedHandler: true }
    )
  )
}

export function registerPatientApi(payload) {
  return wrapApiCall(() =>
    apiPost('/api/auth/register', payload, {
      skipAuth: true,
      skipUnauthorizedHandler: true,
    })
  )
}

export function fetchAuthMeApi(options) {
  return wrapApiCall(() =>
    apiGet('/api/auth/me', { ...options, skipUnauthorizedHandler: true })
  )
}

export function logoutApi() {
  return wrapApiCall(() =>
    apiPost('/api/auth/logout', {}, { skipUnauthorizedHandler: true })
  )
}

export async function fetchBootstrapApi(options) {
  const res = await wrapApiCall(() => apiGet('/api/bootstrap', options))
  if (!res.ok) return res
  return {
    ...res,
    data: normalizeBootstrapPayload(res.data),
  }
}

export function updateClinicSettingsApi(settingsPayload) {
  return wrapApiCall(() => apiPut('/api/settings', settingsPayload))
}

export function createStaffUserApi(staffPayload) {
  return wrapApiCall(() => apiPost('/api/admin/users', staffPayload))
}

export function updateStaffStatusApi(userId, isActive) {
  return wrapApiCall(() =>
    apiPatch(`/api/admin/users/${encodeURIComponent(userId)}/status`, { isActive })
  )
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

export function markAllNotificationsReadApi() {
  return wrapApiCall(() => apiPatch('/api/notifications/read-all', {}))
}
