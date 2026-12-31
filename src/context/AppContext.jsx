import { useCallback, useMemo, useState } from 'react'
import {
  cancelAppointment as cancelStoredAppointment,
  createAppointment as createStoredAppointment,
  rescheduleAppointment as rescheduleStoredAppointment,
} from '../services/appointmentService'
import {
  initializeStorage,
  resetDemoData as resetStoredDemoData,
  setCurrentUserId,
} from '../services/storageService'
import { AppContext } from './useApp'

function buildInitialState() {
  const initialized = initializeStorage()
  return {
    appData: initialized.data,
    storageWarning: initialized.warning,
    storageError: initialized.error,
  }
}

/**
 * Global application state provider hydrated synchronously from `storageService.js`.
 */
export function AppProvider({ children }) {
  const [initial] = useState(buildInitialState)
  const [appData, setAppData] = useState(initial.appData)
  const [storageWarning, setStorageWarning] = useState(initial.storageWarning)
  const [storageError, setStorageError] = useState(initial.storageError)
  const [resetMessage, setResetMessage] = useState(null)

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

  const applyMutationResult = useCallback((result) => {
    if (!result.ok) {
      if (result.partialWrite) {
        if (Array.isArray(result.queueTokens)) {
          setAppData((prev) => ({ ...prev, queueTokens: result.queueTokens }))
        }
        if (result.warning) {
          setStorageWarning(result.warning)
        }
      }
      return result
    }
    setAppData((prev) => ({
      ...prev,
      appointments: result.appointments,
      queueTokens: result.queueTokens,
      notifications: result.notifications,
    }))
    setStorageError(null)
    if (result.warning) {
      setStorageWarning(result.warning)
    }
    return result
  }, [])

  const bookAppointment = useCallback(
    ({ doctorId, date, time }) => {
      if (!currentPatient) {
        return {
          ok: false,
          error: 'No patient profile is linked to the active demo user.',
        }
      }
      const result = createStoredAppointment({
        patientId: currentPatient.id,
        doctorId,
        date,
        time,
      })
      return applyMutationResult(result)
    },
    [applyMutationResult, currentPatient]
  )

  const cancelAppointment = useCallback(
    (appointmentId) => {
      const result = cancelStoredAppointment(appointmentId)
      return applyMutationResult(result)
    },
    [applyMutationResult]
  )

  const rescheduleAppointment = useCallback(
    (appointmentId, { date, time }) => {
      const result = rescheduleStoredAppointment(appointmentId, { date, time })
      return applyMutationResult(result)
    },
    [applyMutationResult]
  )

  const loginAsRole = useCallback(
    (role) => {
      const matched =
        appData.users.find((user) => user.role === role && user.isActive) ?? null
      const nextId = matched ? matched.id : null
      const writeResult = setCurrentUserId(nextId)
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
    const writeResult = setCurrentUserId(null)
    if (!writeResult.ok) {
      setStorageError(writeResult.error)
    }
    setAppData((prev) => ({ ...prev, currentUserId: null }))
    setResetMessage(null)
  }, [])

  const resetDemoData = useCallback(() => {
    const result = resetStoredDemoData()
    if (!result.ok) {
      setStorageError(result.error)
      return { ok: false, error: result.error }
    }
    setAppData(result.data)
    setStorageError(null)
    setStorageWarning(null)
    setResetMessage(
      'Demo data has been reset to the original fictional LocalStorage dataset.'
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
      currentUser,
      currentPatient,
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
      loginAsRole,
      logout,
      resetDemoData,
      clearNotice,
      bookAppointment,
      cancelAppointment,
      rescheduleAppointment,
    }),
    [
      currentUser,
      currentPatient,
      appData,
      storageError,
      storageWarning,
      resetMessage,
      loginAsRole,
      logout,
      resetDemoData,
      clearNotice,
      bookAppointment,
      cancelAppointment,
      rescheduleAppointment,
    ]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export default AppProvider
