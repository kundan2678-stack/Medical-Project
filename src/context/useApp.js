import { createContext, useContext } from 'react'

export const AppContext = createContext(null)

/**
 * Hook to access MediQueue global state and role actions.
 */
export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used inside an AppProvider')
  }
  return context
}
