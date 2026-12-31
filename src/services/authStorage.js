const AUTH_TOKEN_KEY = 'mediqueue_auth_token'

const LEGACY_KEYS = [
  'mediqueue:v1:schema_version',
  'mediqueue:v1:current_user_id',
  'mediqueue:v1:users',
  'mediqueue:v1:patients',
  'mediqueue:v1:doctors',
  'mediqueue:v1:departments',
  'mediqueue:v1:schedules',
  'mediqueue:v1:appointments',
  'mediqueue:v1:queue_tokens',
  'mediqueue:v1:notifications',
]

function resolveSessionStorage() {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    return window.sessionStorage
  }
  return globalThis.sessionStorage ?? null
}

export function clearLegacyBrowserKeys() {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    for (const key of LEGACY_KEYS) {
      window.localStorage.removeItem(key)
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

export function getAuthToken() {
  const storage = resolveSessionStorage()
  if (!storage) return null
  try {
    const token = storage.getItem(AUTH_TOKEN_KEY)
    return typeof token === 'string' && token.trim() ? token : null
  } catch {
    return null
  }
}

export function setAuthToken(token) {
  const storage = resolveSessionStorage()
  clearLegacyBrowserKeys()
  if (!storage) return
  try {
    if (typeof token === 'string' && token.trim()) {
      storage.setItem(AUTH_TOKEN_KEY, token.trim())
    } else {
      storage.removeItem(AUTH_TOKEN_KEY)
    }
  } catch {
    // Ignore storage quota or security restrictions
  }
}

export function clearAuthToken() {
  const storage = resolveSessionStorage()
  clearLegacyBrowserKeys()
  if (!storage) return
  try {
    storage.removeItem(AUTH_TOKEN_KEY)
  } catch {
    // Ignore storage access restrictions
  }
}
