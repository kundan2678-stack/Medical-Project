import { useCallback, useState } from 'react'

/**
 * React hook for non-domain UI preferences (e.g., `mediqueue:ui:sidebar_collapsed`).
 * Do NOT use this hook for clinic/domain data—all `mediqueue:v1:*` domain persistence
 * belongs exclusively in `src/services/storageService.js`.
 */
function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key)
      return item !== null ? JSON.parse(item) : initialValue
    } catch {
      return initialValue
    }
  })

  const setValue = useCallback(
    (valueOrUpdater) => {
      setStoredValue((prev) => {
        const nextValue =
          typeof valueOrUpdater === 'function' ? valueOrUpdater(prev) : valueOrUpdater
        try {
          window.localStorage.setItem(key, JSON.stringify(nextValue))
        } catch {
          // Ignore storage quota or private-mode access errors for UI preferences
        }
        return nextValue
      })
    },
    [key]
  )

  return [storedValue, setValue]
}

export default useLocalStorage
