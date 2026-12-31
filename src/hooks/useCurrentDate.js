import { useEffect, useState } from 'react'
import { getTodayIso } from '../utils/dateHelpers'

function getMsUntilNextLocalMidnight() {
  const now = new Date()
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    50
  )
  return Math.max(1000, nextMidnight.getTime() - now.getTime())
}

/**
 * Tracks the current local calendar date (`YYYY-MM-DD`) and updates automatically
 * across local midnight or when the browser tab regains focus/visibility.
 */
function useCurrentDate() {
  const [todayIso, setTodayIso] = useState(() => getTodayIso())

  useEffect(() => {
    let timeoutId = null

    const syncAndSchedule = () => {
      const current = getTodayIso()
      setTodayIso((prev) => (prev === current ? prev : current))
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId)
      }
      timeoutId = window.setTimeout(syncAndSchedule, getMsUntilNextLocalMidnight())
    }

    const handleResume = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') {
        return
      }
      syncAndSchedule()
    }

    syncAndSchedule()
    window.addEventListener('focus', handleResume)
    document.addEventListener('visibilitychange', handleResume)

    return () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId)
      }
      window.removeEventListener('focus', handleResume)
      document.removeEventListener('visibilitychange', handleResume)
    }
  }, [])

  return todayIso
}

export default useCurrentDate
