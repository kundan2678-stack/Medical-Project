import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { setUnauthorizedHandler } from '../services/apiClient'
import {
  callNextPatientApi,
  cancelAppointmentApi,
  checkInAppointmentApi,
  createAppointmentApi,
  createDepartmentApi,
  createDoctorApi,
  createStaffUserApi,
  deleteDepartmentApi,
  deleteDoctorApi,
  fetchAuthMeApi,
  fetchBootstrapApi,
  fetchPublicDirectoryApi,
  fetchPublicSettingsApi,
  loginApi,
  logoutApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
  registerPatientApi,
  registerWalkInApi,
  rescheduleAppointmentApi,
  saveDoctorScheduleApi,
  updateClinicSettingsApi,
  updateDepartmentApi,
  updateDoctorApi,
  updateDoctorAvailabilityApi,
  updateQueueTokenStatusApi,
  updateStaffStatusApi,
} from '../services/apiService'
import {
  clearAuthToken,
  clearLegacyBrowserKeys,
  getAuthToken,
  setAuthToken,
} from '../services/authStorage'
import { AppContext } from './useApp'

const DEFAULT_CLINIC_SETTINGS = {
  id: 'default',
  clinicName: 'MediQueue',
  tagline: 'Smart Clinic Appointment & Queue Management',
  supportEmail: '',
  supportPhone: '',
  emergencyPhone: '',
  address: '',
  city: '',
  openingHours: '',
  footerNote: '',
  privacyPolicyText: '',
  termsText: '',
}

function buildInitialAppData() {
  return {
    users: [],
    patients: [],
    doctors: [],
    departments: [],
    schedules: [],
    appointments: [],
    occupiedSlots: [],
    queueTokens: [],
    notifications: [],
  }
}

/**
 * Global application state provider hydrated via Express + MongoDB REST APIs.
 * Stores only the authenticated session JWT in browser `sessionStorage`.
 */
export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [authPatient, setAuthPatient] = useState(null)
  const [authDoctor, setAuthDoctor] = useState(null)
  const [clinicSettings, setClinicSettings] = useState(DEFAULT_CLINIC_SETTINGS)
  const [appData, setAppData] = useState(buildInitialAppData)
  const [isLoading, setIsLoading] = useState(true)
  const [authNotice, setAuthNotice] = useState(null)
  const [storageWarning, setStorageWarning] = useState(null)
  const [storageError, setStorageError] = useState(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    clearLegacyBrowserKeys()
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    const clinicName = clinicSettings?.clinicName?.trim() || 'MediQueue'
    document.title = `${clinicName} — Clinic Appointment & Queue Management`
  }, [clinicSettings?.clinicName])

  const applySignedOutState = useCallback((noticeMessage = null) => {
    setCurrentUser(null)
    setAuthPatient(null)
    setAuthDoctor(null)
    setAppData((prev) => ({
      ...buildInitialAppData(),
      doctors: prev.doctors,
      departments: prev.departments,
      schedules: prev.schedules,
    }))
    if (noticeMessage) {
      setAuthNotice(noticeMessage)
    }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!mountedRef.current) return
      applySignedOutState('Your session has expired. Please sign in again.')
    })
    return () => setUnauthorizedHandler(null)
  }, [applySignedOutState])

  const loadAuthenticatedWorkspace = useCallback(async ({ signal } = {}) => {
    const bootstrapRes = await fetchBootstrapApi({ signal })
    if (!mountedRef.current || bootstrapRes.aborted) {
      return bootstrapRes
    }
    if (!bootstrapRes.ok) {
      setStorageError(bootstrapRes.error)
      return bootstrapRes
    }
    const { settings, ...collections } = bootstrapRes.data
    if (settings) {
      setClinicSettings(settings)
    }
    setAppData(collections)
    setStorageError(null)
    return bootstrapRes
  }, [])

  const initializeSession = useCallback(async ({ signal } = {}) => {
    const [settingsRes, directoryRes] = await Promise.all([
      fetchPublicSettingsApi({ signal }),
      fetchPublicDirectoryApi({ signal }),
    ])

    if (!mountedRef.current || settingsRes.aborted || directoryRes.aborted) {
      return
    }

    if (settingsRes.ok && settingsRes.data) {
      setClinicSettings(settingsRes.data)
    }
    if (directoryRes.ok && directoryRes.data) {
      setAppData((prev) => ({
        ...prev,
        doctors: directoryRes.data.doctors,
        departments: directoryRes.data.departments,
        schedules: directoryRes.data.schedules,
      }))
    }

    const networkError =
      (!settingsRes.ok && settingsRes.isNetworkError && settingsRes.error) ||
      (!directoryRes.ok && directoryRes.isNetworkError && directoryRes.error) ||
      null

    const existingToken = getAuthToken()
    if (!existingToken) {
      setStorageError(networkError)
      setIsLoading(false)
      return
    }

    const meRes = await fetchAuthMeApi({ signal })
    if (!mountedRef.current || meRes.aborted) {
      return
    }

    if (!meRes.ok) {
      if (meRes.isNetworkError) {
        setStorageError(meRes.error)
        setIsLoading(false)
        return
      }
      clearAuthToken()
      applySignedOutState(
        meRes.status === 403
          ? meRes.error
          : 'Your previous session expired. Please sign in again.'
      )
      setStorageError(null)
      setIsLoading(false)
      return
    }

    setCurrentUser(meRes.data.user)
    setAuthPatient(meRes.data.patient ?? null)
    setAuthDoctor(meRes.data.doctor ?? null)

    const bootRes = await fetchBootstrapApi({ signal })
    if (!mountedRef.current || bootRes.aborted) {
      return
    }

    if (!bootRes.ok) {
      setStorageError(bootRes.error)
      setIsLoading(false)
      return
    }

    const { settings, ...collections } = bootRes.data
    if (settings) {
      setClinicSettings(settings)
    }
    setAppData(collections)
    setStorageError(null)
    setIsLoading(false)
  }, [applySignedOutState])

  useEffect(() => {
    const controller = new AbortController()
    void initializeSession({ signal: controller.signal })
    return () => controller.abort()
  }, [initializeSession])

  const retryBootstrap = useCallback(() => {
    setIsLoading(true)
    return initializeSession()
  }, [initializeSession])

  const runMutation = useCallback(
    async (apiCallFn) => {
      const result = await apiCallFn()
      if (!mountedRef.current) return result

      if (!result.ok) {
        if (result.isNetworkError || result.code === 'PARTIAL_WRITE') {
          setStorageError(result.error)
        }
        return result
      }

      const syncResult = await loadAuthenticatedWorkspace()
      if (!mountedRef.current) return result

      if (!syncResult.ok) {
        setStorageWarning(
          result.warning ??
            `Change saved, but refreshing latest clinic data failed: ${syncResult.error}`
        )
      } else {
        setStorageError(null)
        if (result.warning) {
          setStorageWarning(result.warning)
        }
      }

      return result
    },
    [loadAuthenticatedWorkspace]
  )

  const currentPatient = useMemo(() => {
    if (!currentUser || String(currentUser.role).toUpperCase() !== 'PATIENT') return null
    return (
      appData.patients.find((patient) => patient.userId === currentUser.id) ??
      authPatient
    )
  }, [appData.patients, authPatient, currentUser])

  const currentDoctor = useMemo(() => {
    if (!currentUser || String(currentUser.role).toUpperCase() !== 'DOCTOR') return null
    if (currentUser.doctorId) {
      return (
        appData.doctors.find((doctor) => doctor.id === currentUser.doctorId) ??
        authDoctor
      )
    }
    return (
      appData.doctors.find(
        (doctor) => doctor.email?.toLowerCase() === currentUser.email.toLowerCase()
      ) ?? authDoctor
    )
  }, [appData.doctors, authDoctor, currentUser])

  const loginWithPassword = useCallback(
    async ({ email, password }) => {
      const res = await loginApi({ email, password })
      if (!mountedRef.current) return res
      if (!res.ok) {
        return res
      }

      setAuthToken(res.data.token)
      setCurrentUser(res.data.user)
      setAuthPatient(res.data.patient ?? null)
      setAuthDoctor(res.data.doctor ?? null)
      setAuthNotice(null)
      setStorageError(null)

      await loadAuthenticatedWorkspace()
      return res
    },
    [loadAuthenticatedWorkspace]
  )

  const registerPatientAccount = useCallback(
    async (formData) => {
      const res = await registerPatientApi(formData)
      if (!mountedRef.current) return res
      if (!res.ok) {
        return res
      }

      setAuthToken(res.data.token)
      setCurrentUser(res.data.user)
      setAuthPatient(res.data.patient ?? null)
      setAuthDoctor(null)
      setAuthNotice(null)
      setStorageError(null)

      await loadAuthenticatedWorkspace()
      return res
    },
    [loadAuthenticatedWorkspace]
  )

  const logout = useCallback(async () => {
    clearAuthToken()
    applySignedOutState(null)
    setStorageWarning(null)
    setStorageError(null)
    await logoutApi()
  }, [applySignedOutState])

  const bookAppointment = useCallback(
    async ({ doctorId, date, time }) => {
      if (!currentPatient) {
        return {
          ok: false,
          error: 'No patient profile is linked to your account.',
        }
      }
      return runMutation(() =>
        createAppointmentApi({
          patientId: currentPatient.id,
          doctorId,
          date,
          time,
        })
      )
    },
    [runMutation, currentPatient]
  )

  const cancelAppointment = useCallback(
    (appointmentId) => runMutation(() => cancelAppointmentApi(appointmentId)),
    [runMutation]
  )

  const rescheduleAppointment = useCallback(
    (appointmentId, { date, time }) =>
      runMutation(() => rescheduleAppointmentApi(appointmentId, { date, time })),
    [runMutation]
  )

  const updateDoctorAvailability = useCallback(
    (doctorId, available) =>
      runMutation(() => updateDoctorAvailabilityApi(doctorId, available)),
    [runMutation]
  )

  const saveDoctorSchedule = useCallback(
    ({ doctorId, date, availableSlots }) =>
      runMutation(() => saveDoctorScheduleApi({ doctorId, date, availableSlots })),
    [runMutation]
  )

  const checkInAppointment = useCallback(
    (appointmentId) => runMutation(() => checkInAppointmentApi(appointmentId)),
    [runMutation]
  )

  const registerWalkIn = useCallback(
    (walkInData) => runMutation(() => registerWalkInApi(walkInData)),
    [runMutation]
  )

  const callNextPatient = useCallback(
    (doctorId, queueDate) =>
      runMutation(() => callNextPatientApi(doctorId, queueDate)),
    [runMutation]
  )

  const findTokenIdForAppointment = useCallback(
    (appointmentId) => {
      const appt = appData.appointments.find((item) => item.id === appointmentId)
      if (appt?.tokenId) return appt.tokenId
      const matchedToken = appData.queueTokens.find(
        (token) => token.appointmentId === appointmentId && token.status !== 'CANCELLED'
      )
      return matchedToken?.id ?? null
    },
    [appData.appointments, appData.queueTokens]
  )

  const transitionByAppointment = useCallback(
    async (appointmentId, status) => {
      const tokenId = findTokenIdForAppointment(appointmentId)
      if (!tokenId) {
        return {
          ok: false,
          error: 'No active queue token is linked to this appointment.',
        }
      }
      return runMutation(() => updateQueueTokenStatusApi(tokenId, status))
    },
    [findTokenIdForAppointment, runMutation]
  )

  const startConsultation = useCallback(
    (appointmentId) => transitionByAppointment(appointmentId, 'IN_CONSULTATION'),
    [transitionByAppointment]
  )

  const completeConsultation = useCallback(
    (appointmentId) => transitionByAppointment(appointmentId, 'COMPLETED'),
    [transitionByAppointment]
  )

  const cancelQueueEntry = useCallback(
    async (appointmentId) => {
      const appt = appData.appointments.find((item) => item.id === appointmentId)
      if (appt && appt.status === 'BOOKED' && !appt.tokenId) {
        return cancelAppointment(appointmentId)
      }
      return transitionByAppointment(appointmentId, 'CANCELLED')
    },
    [appData.appointments, cancelAppointment, transitionByAppointment]
  )

  const createDoctor = useCallback(
    (doctorData) => runMutation(() => createDoctorApi(doctorData)),
    [runMutation]
  )

  const updateDoctor = useCallback(
    (doctorId, updates) => runMutation(() => updateDoctorApi(doctorId, updates)),
    [runMutation]
  )

  const deleteDoctor = useCallback(
    (doctorId) => runMutation(() => deleteDoctorApi(doctorId)),
    [runMutation]
  )

  const createDepartment = useCallback(
    (deptData) => runMutation(() => createDepartmentApi(deptData)),
    [runMutation]
  )

  const updateDepartment = useCallback(
    (deptId, updates) => runMutation(() => updateDepartmentApi(deptId, updates)),
    [runMutation]
  )

  const deleteDepartment = useCallback(
    (deptId) => runMutation(() => deleteDepartmentApi(deptId)),
    [runMutation]
  )

  const createStaffAccount = useCallback(
    (staffPayload) => runMutation(() => createStaffUserApi(staffPayload)),
    [runMutation]
  )

  const toggleStaffStatus = useCallback(
    (userId, isActive) => runMutation(() => updateStaffStatusApi(userId, isActive)),
    [runMutation]
  )

  const updateClinicSettings = useCallback(
    async (settingsPayload) => {
      const res = await updateClinicSettingsApi(settingsPayload)
      if (!mountedRef.current) return res
      if (res.ok && res.data) {
        setClinicSettings(res.data)
        setStorageError(null)
      } else if (res.isNetworkError) {
        setStorageError(res.error)
      }
      return res
    },
    []
  )

  const markNotificationRead = useCallback(
    (notificationId) => runMutation(() => markNotificationReadApi(notificationId)),
    [runMutation]
  )

  const markAllNotificationsRead = useCallback(
    () => runMutation(() => markAllNotificationsReadApi()),
    [runMutation]
  )

  const clearNotice = useCallback((type) => {
    if (type === 'auth') setAuthNotice(null)
    if (type === 'error') setStorageError(null)
    if (type === 'warning') setStorageWarning(null)
  }, [])

  const value = useMemo(
    () => ({
      isLoading,
      currentUser,
      currentPatient,
      currentDoctor,
      clinicSettings,
      users: appData.users,
      patients: appData.patients,
      doctors: appData.doctors,
      departments: appData.departments,
      schedules: appData.schedules,
      appointments: appData.appointments,
      occupiedSlots: appData.occupiedSlots,
      queueTokens: appData.queueTokens,
      notifications: appData.notifications,
      authNotice,
      storageError,
      storageWarning,
      retryBootstrap,
      loginWithPassword,
      registerPatientAccount,
      logout,
      clearNotice,
      bookAppointment,
      cancelAppointment,
      rescheduleAppointment,
      updateDoctorAvailability,
      saveDoctorSchedule,
      checkInAppointment,
      registerWalkIn,
      callNextPatient,
      startConsultation,
      completeConsultation,
      cancelQueueEntry,
      createDoctor,
      updateDoctor,
      deleteDoctor,
      createDepartment,
      updateDepartment,
      deleteDepartment,
      createStaffAccount,
      toggleStaffStatus,
      updateClinicSettings,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      isLoading,
      currentUser,
      currentPatient,
      currentDoctor,
      clinicSettings,
      appData,
      authNotice,
      storageError,
      storageWarning,
      retryBootstrap,
      loginWithPassword,
      registerPatientAccount,
      logout,
      clearNotice,
      bookAppointment,
      cancelAppointment,
      rescheduleAppointment,
      updateDoctorAvailability,
      saveDoctorSchedule,
      checkInAppointment,
      registerWalkIn,
      callNextPatient,
      startConsultation,
      completeConsultation,
      cancelQueueEntry,
      createDoctor,
      updateDoctor,
      deleteDoctor,
      createDepartment,
      updateDepartment,
      deleteDepartment,
      createStaffAccount,
      toggleStaffStatus,
      updateClinicSettings,
      markNotificationRead,
      markAllNotificationsRead,
    ]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export default AppProvider
