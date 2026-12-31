import { useCallback, useMemo, useState } from 'react'
import {
  cancelAppointment as cancelStoredAppointment,
  createAppointment as createStoredAppointment,
  rescheduleAppointment as rescheduleStoredAppointment,
} from '../services/appointmentService'
import {
  createDepartment as createStoredDepartment,
  deleteDepartment as deleteStoredDepartment,
  updateDepartment as updateStoredDepartment,
} from '../services/departmentService'
import {
  createDoctor as createStoredDoctor,
  deleteDoctor as deleteStoredDoctor,
  saveDoctorSchedule as saveStoredDoctorSchedule,
  updateDoctor as updateStoredDoctor,
  updateDoctorAvailability as updateStoredDoctorAvailability,
} from '../services/doctorService'
import {
  callNextPatient as callNextStoredPatient,
  cancelQueueEntry as cancelStoredQueueEntry,
  checkInAppointment as checkInStoredAppointment,
  completeConsultation as completeStoredConsultation,
  registerWalkIn as registerStoredWalkIn,
  startConsultation as startStoredConsultation,
} from '../services/queueService'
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

  const applyMutationResult = useCallback((result) => {
    if (!result.ok) {
      if (result.partialWrite) {
        setAppData((prev) => ({
          ...prev,
          ...(Array.isArray(result.users) ? { users: result.users } : {}),
          ...(Array.isArray(result.patients) ? { patients: result.patients } : {}),
          ...(Array.isArray(result.queueTokens) ? { queueTokens: result.queueTokens } : {}),
          ...(Array.isArray(result.appointments)
            ? { appointments: result.appointments }
            : {}),
        }))
        if (result.warning) {
          setStorageWarning(result.warning)
        }
      }
      return result
    }

    setAppData((prev) => ({
      ...prev,
      ...(Array.isArray(result.users) ? { users: result.users } : {}),
      ...(Array.isArray(result.doctors) ? { doctors: result.doctors } : {}),
      ...(Array.isArray(result.departments) ? { departments: result.departments } : {}),
      ...(Array.isArray(result.schedules) ? { schedules: result.schedules } : {}),
      ...(Array.isArray(result.patients) ? { patients: result.patients } : {}),
      ...(Array.isArray(result.appointments) ? { appointments: result.appointments } : {}),
      ...(Array.isArray(result.queueTokens) ? { queueTokens: result.queueTokens } : {}),
      ...(Array.isArray(result.notifications) ? { notifications: result.notifications } : {}),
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
      return applyMutationResult(
        createStoredAppointment({
          patientId: currentPatient.id,
          doctorId,
          date,
          time,
        })
      )
    },
    [applyMutationResult, currentPatient]
  )

  const cancelAppointment = useCallback(
    (appointmentId) => applyMutationResult(cancelStoredAppointment(appointmentId)),
    [applyMutationResult]
  )

  const rescheduleAppointment = useCallback(
    (appointmentId, { date, time }) =>
      applyMutationResult(rescheduleStoredAppointment(appointmentId, { date, time })),
    [applyMutationResult]
  )

  const updateDoctorAvailability = useCallback(
    (doctorId, available) =>
      applyMutationResult(updateStoredDoctorAvailability(doctorId, available)),
    [applyMutationResult]
  )

  const saveDoctorSchedule = useCallback(
    ({ doctorId, date, availableSlots }) =>
      applyMutationResult(saveStoredDoctorSchedule({ doctorId, date, availableSlots })),
    [applyMutationResult]
  )

  const checkInAppointment = useCallback(
    (appointmentId) => applyMutationResult(checkInStoredAppointment(appointmentId)),
    [applyMutationResult]
  )

  const registerWalkIn = useCallback(
    (walkInData) => applyMutationResult(registerStoredWalkIn(walkInData)),
    [applyMutationResult]
  )

  const callNextPatient = useCallback(
    (doctorId, queueDate) =>
      applyMutationResult(callNextStoredPatient(doctorId, queueDate)),
    [applyMutationResult]
  )

  const startConsultation = useCallback(
    (appointmentId) => applyMutationResult(startStoredConsultation(appointmentId)),
    [applyMutationResult]
  )

  const completeConsultation = useCallback(
    (appointmentId) => applyMutationResult(completeStoredConsultation(appointmentId)),
    [applyMutationResult]
  )

  const cancelQueueEntry = useCallback(
    (appointmentId) => applyMutationResult(cancelStoredQueueEntry(appointmentId)),
    [applyMutationResult]
  )

  const createDoctor = useCallback(
    (doctorData) => applyMutationResult(createStoredDoctor(doctorData)),
    [applyMutationResult]
  )

  const updateDoctor = useCallback(
    (doctorId, updates) => applyMutationResult(updateStoredDoctor(doctorId, updates)),
    [applyMutationResult]
  )

  const deleteDoctor = useCallback(
    (doctorId) => applyMutationResult(deleteStoredDoctor(doctorId)),
    [applyMutationResult]
  )

  const createDepartment = useCallback(
    (deptData) => applyMutationResult(createStoredDepartment(deptData)),
    [applyMutationResult]
  )

  const updateDepartment = useCallback(
    (deptId, updates) => applyMutationResult(updateStoredDepartment(deptId, updates)),
    [applyMutationResult]
  )

  const deleteDepartment = useCallback(
    (deptId) => applyMutationResult(deleteStoredDepartment(deptId)),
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
    }),
    [
      currentUser,
      currentPatient,
      currentDoctor,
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
    ]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export default AppProvider
