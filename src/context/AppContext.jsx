import { useCallback, useMemo, useState } from 'react'
import { AppContext } from './useApp'

const DEMO_USERS = [
  {
    id: 'user-patient-1',
    name: 'Priya Nair',
    email: 'priya.nair@demo.mediqueue.local',
    role: 'patient',
    isActive: true,
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'user-doctor-1',
    name: 'Dr. Aarav Mehta',
    email: 'aarav.mehta@demo.mediqueue.local',
    role: 'doctor',
    isActive: true,
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'user-receptionist-1',
    name: 'Samira Khan',
    email: 'samira.khan@demo.mediqueue.local',
    role: 'receptionist',
    isActive: true,
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'user-admin-1',
    name: 'Jordan Brooks',
    email: 'jordan.brooks@demo.mediqueue.local',
    role: 'admin',
    isActive: true,
    createdAt: '2026-12-01T09:00:00.000Z',
  },
]

/**
 * Global application state provider.
 * Day 4 uses in-memory demo role state; Day 5 swaps in `storageService.js` + `seedData.js`.
 */
export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [resetMessage, setResetMessage] = useState(null)
  const [storageError, setStorageError] = useState(null)
  const [storageWarning, setStorageWarning] = useState(null)

  const loginAsRole = useCallback((role) => {
    const matched = DEMO_USERS.find((user) => user.role === role && user.isActive) ?? null
    setCurrentUser(matched)
    setResetMessage(null)
    return matched
  }, [])

  const logout = useCallback(() => {
    setCurrentUser(null)
    setResetMessage(null)
  }, [])

  const resetDemoData = useCallback(() => {
    setResetMessage(
      'Demo data reset preview confirmed. Persistent LocalStorage seeding connects on Day 5.'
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
      users: DEMO_USERS,
      patients: [],
      doctors: [],
      departments: [],
      schedules: [],
      appointments: [],
      queueTokens: [],
      notifications: [],
      storageError,
      storageWarning,
      resetMessage,
      loginAsRole,
      logout,
      resetDemoData,
      clearNotice,
    }),
    [
      currentUser,
      storageError,
      storageWarning,
      resetMessage,
      loginAsRole,
      logout,
      resetDemoData,
      clearNotice,
    ]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export default AppProvider
