import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  callNextPatientApi,
  cancelAppointmentApi,
  checkInAppointmentApi,
  createAppointmentApi,
  createDepartmentApi,
  createDoctorApi,
  deleteDepartmentApi,
  deleteDoctorApi,
  fetchBootstrapApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
  persistSessionUserId,
  registerWalkInApi,
  rescheduleAppointmentApi,
  resetDemoApi,
  saveDoctorScheduleApi,
  updateDepartmentApi,
  updateDoctorApi,
  updateDoctorAvailabilityApi,
  updateQueueTokenStatusApi,
} from '../services/apiService'
import { getCurrentUserId } from '../services/storageService'
import { AppContext } from './useApp'

function buildEmptyAppData() {
  return {
    currentUserId: getCurrentUserId(),
    users: [],
    patients: [],
    doctors: [],
    departments: [],
    schedules: [],
    appointments: [],
    queueTokens: [],
    notifications: [],
  }
}

/**
 * Global application state provider hydrated asynchronously from `/api/bootstrap`.
 * Persists only the selected demo role ID (`mediqueue:v1:current_user_id`) locally.
 */
export function AppProvider({ children }) {
  const [appData, setAppData] = useState(buildEmptyAppData)
  const [isLoading, setIsLoading] = useState(true)
  const [storageWarning, setStorageWarning] = useState(null)
  const [storageError, setStorageError] = useState(null)
  const [resetMessage, setResetMessage] = useState(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const loadBootstrap = useCallback(async ({ signal } = {}) => {
    const result = await fetchBootstrapApi({ signal })
    if (!mountedRef.current || result.aborted) {
      return result
    }

    if (!result.ok) {
      setStorageError(result.error)
      setIsLoading(false)
      return result
    }

    setAppData(result.data)
    setStorageError(null)
    setIsLoading(false)
    return result
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      const result = await fetchBootstrapApi({ signal: controller.signal })
      if (!mountedRef.current || result.aborted) {
        return
      }
      if (!result.ok) {
        setStorageError(result.error)
        setIsLoading(false)
        return
      }
      setAppData(result.data)
      setStorageError(null)
      setIsLoading(false)
    })()
    return () => controller.abort()
  }, [])

  const retryBootstrap = useCallback(() => {
    setIsLoading(true)
    return loadBootstrap()
  }, [loadBootstrap])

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

      const syncResult = await loadBootstrap()
      if (!mountedRef.current) return result

      if (!syncResult.ok) {
        setStorageWarning(
          result.warning ??
            `Change saved, but refreshing latest state failed: ${syncResult.error}`
        )
      } else {
        setStorageError(null)
        if (result.warning) {
          setStorageWarning(result.warning)
        }
      }

      return result
    },
    [loadBootstrap]
  )

  const currentUser = useMemo(() => {
    if (!appData.currentUserId) return null
    return (
      appData.users.find(
        (user) => user.id === appData.currentUserId && user.isActive
      ) ?? null
    )
  }, [appData.currentUserId, appData.users])

  const currentPatient = useMemo(() => {
    if (!currentUser || currentUser.role !== 'patient') return null
    return appData.patients.find((patient) => patient.userId === currentUser.id) ?? null
  }, [appData.patients, currentUser])

  const currentDoctor = useMemo(() => {
    if (!currentUser || String(currentUser.role).toLowerCase() !== 'doctor') return null
    if (currentUser.doctorId) {
      return appData.doctors.find((doctor) => doctor.id === currentUser.doctorId) ?? null
    }
    return (
      appData.doctors.find(
        (doctor) => doctor.email.toLowerCase() === currentUser.email.toLowerCase()
      ) ?? null
    )
  }, [appData.doctors, currentUser])

  const bookAppointment = useCallback(
    async ({ doctorId, date, time }) => {
      if (!currentPatient) {
        return {
          ok: false,
          error: 'No patient profile is linked to the active demo user.',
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

  const markNotificationRead = useCallback(
    (notificationId) => runMutation(() => markNotificationReadApi(notificationId)),
    [runMutation]
  )

  const markAllNotificationsRead = useCallback(
    (userId = currentUser?.id) =>
      runMutation(() => markAllNotificationsReadApi(userId)),
    [currentUser?.id, runMutation]
  )

  const loginAsRole = useCallback(
    (role) => {
      const matched =
        appData.users.find((user) => user.role === role && user.isActive) ?? null
      const nextId = matched ? matched.id : null
      const writeResult = persistSessionUserId(nextId)
      if (!writeResult.ok) {
        setStorageError(writeResult.error)
      }
      setAppData((prev) => ({ ...prev, currentUserId: nextId }))
      setResetMessage(null)
      return matched
    },
    [appData.users]
  )

  const logout = useCallback(() => {
    const writeResult = persistSessionUserId(null)
    if (!writeResult.ok) {
      setStorageError(writeResult.error)
    }
    setAppData((prev) => ({ ...prev, currentUserId: null }))
    setResetMessage(null)
  }, [])

  const resetDemoData = useCallback(async () => {
    const result = await resetDemoApi()
    if (!mountedRef.current) return result

    if (!result.ok) {
      setStorageError(result.error)
      return { ok: false, error: result.error }
    }
    setAppData(result.data)
    setStorageError(null)
    setStorageWarning(null)
    setResetMessage(
      'Demo data has been reset in MongoDB to the original fictional dataset.'
    )
    return { ok: true }
  }, [])

  const clearNotice = useCallback((type) => {
    if (type === 'reset') setResetMessage(null)
    if (type === 'error') setStorageError(null)
    if (type === 'warning') setStorageWarning(null)
  }, [])

  const value = useMemo(
    () => ({
      isLoading,
      currentUser,
      currentPatient,
      currentDoctor,
      users: appData.users,
      patients: appData.patients,
      doctors: appData.doctors,
      departments: appData.departments,
      schedules: appData.schedules,
      appointments: appData.appointments,
      queueTokens: appData.queueTokens,
      notifications: appData.notifications,
      storageError,
      storageWarning,
      resetMessage,
      retryBootstrap,
      loginAsRole,
      logout,
      resetDemoData,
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
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      isLoading,
      currentUser,
      currentPatient,
      currentDoctor,
      appData,
      storageError,
      storageWarning,
      resetMessage,
      retryBootstrap,
      loginAsRole,
      logout,
      resetDemoData,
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
      markNotificationRead,
      markAllNotificationsRead,
    ]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export default AppProvider
