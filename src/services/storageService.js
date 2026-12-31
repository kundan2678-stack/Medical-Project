import { createSeedData, SCHEMA_VERSION } from '../data/seedData.js'

export const STORAGE_KEYS = {
  SCHEMA_VERSION: 'mediqueue:v1:schema_version',
  CURRENT_USER_ID: 'mediqueue:v1:current_user_id',
  USERS: 'mediqueue:v1:users',
  PATIENTS: 'mediqueue:v1:patients',
  DOCTORS: 'mediqueue:v1:doctors',
  DEPARTMENTS: 'mediqueue:v1:departments',
  SCHEDULES: 'mediqueue:v1:schedules',
  APPOINTMENTS: 'mediqueue:v1:appointments',
  QUEUE_TOKENS: 'mediqueue:v1:queue_tokens',
  NOTIFICATIONS: 'mediqueue:v1:notifications',
}

const ENTITY_KEY_MAP = [
  ['users', STORAGE_KEYS.USERS],
  ['patients', STORAGE_KEYS.PATIENTS],
  ['doctors', STORAGE_KEYS.DOCTORS],
  ['departments', STORAGE_KEYS.DEPARTMENTS],
  ['schedules', STORAGE_KEYS.SCHEDULES],
  ['appointments', STORAGE_KEYS.APPOINTMENTS],
  ['queueTokens', STORAGE_KEYS.QUEUE_TOKENS],
  ['notifications', STORAGE_KEYS.NOTIFICATIONS],
]

function resolveStorage(customStorage) {
  if (customStorage) return customStorage
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage
  }
  return globalThis.localStorage ?? null
}

function safeReadItem(key, fallback, validator, storage) {
  if (!storage) {
    return {
      ok: false,
      missing: true,
      corrupted: false,
      value: fallback,
      error: 'Browser LocalStorage is unavailable in this environment.',
    }
  }

  let raw = null
  try {
    raw = storage.getItem(key)
  } catch {
    return {
      ok: false,
      missing: true,
      corrupted: false,
      value: fallback,
      error: 'Unable to read from browser LocalStorage (access may be blocked).',
    }
  }

  if (raw === null) {
    return { ok: true, missing: true, corrupted: false, value: fallback, error: null }
  }

  try {
    const parsed = JSON.parse(raw)
    if (validator && !validator(parsed)) {
      return { ok: true, missing: false, corrupted: true, value: fallback, error: null }
    }
    return { ok: true, missing: false, corrupted: false, value: parsed, error: null }
  } catch {
    return { ok: true, missing: false, corrupted: true, value: fallback, error: null }
  }
}

function safeSetItem(key, value, storage) {
  if (!storage) {
    return {
      ok: false,
      error: 'Browser LocalStorage is unavailable in this environment.',
    }
  }

  try {
    storage.setItem(key, JSON.stringify(value))
    return { ok: true, error: null }
  } catch (err) {
    const isQuota =
      err?.name === 'QuotaExceededError' ||
      err?.name === 'NS_ERROR_DOM_QUOTA_REACHED'
    return {
      ok: false,
      error: isQuota
        ? 'Browser LocalStorage quota exceeded. Changes could not be saved.'
        : 'Unable to write to browser LocalStorage (storage may be disabled).',
    }
  }
}

/**
 * Non-destructively initializes `mediqueue:v1:*` keys from `seedData.js`.
 * Never overwrites existing valid entity arrays; recovers corrupted JSON keys individually.
 */
export function initializeStorage(customStorage) {
  const storage = resolveStorage(customStorage)
  const seed = createSeedData()
  const warnings = []
  let writeError = null

  const versionRead = safeReadItem(
    STORAGE_KEYS.SCHEMA_VERSION,
    null,
    (v) => typeof v === 'string',
    storage
  )
  if (!versionRead.ok) {
    writeError = versionRead.error
  } else if (
    versionRead.missing ||
    versionRead.corrupted ||
    versionRead.value !== SCHEMA_VERSION
  ) {
    if (versionRead.corrupted) {
      warnings.push('Corrupted schema version in LocalStorage was restored.')
    }
    const versionWrite = safeSetItem(STORAGE_KEYS.SCHEMA_VERSION, SCHEMA_VERSION, storage)
    if (!versionWrite.ok) writeError = versionWrite.error
  }

  const data = {}

  for (const [field, storageKey] of ENTITY_KEY_MAP) {
    const readResult = safeReadItem(storageKey, seed[field], Array.isArray, storage)
    if (!readResult.ok) {
      data[field] = seed[field]
      writeError = writeError || readResult.error
      continue
    }

    if (readResult.missing) {
      data[field] = seed[field]
      const writeResult = safeSetItem(storageKey, seed[field], storage)
      if (!writeResult.ok) writeError = writeError || writeResult.error
    } else if (readResult.corrupted) {
      console.warn(`[MediQueue] Corrupted LocalStorage key "${storageKey}" restored to seed.`)
      warnings.push(`Corrupted LocalStorage data for "${field}" was restored to defaults.`)
      data[field] = seed[field]
      const writeResult = safeSetItem(storageKey, seed[field], storage)
      if (!writeResult.ok) writeError = writeError || writeResult.error
    } else {
      data[field] = readResult.value
    }
  }

  const userIdRead = safeReadItem(
    STORAGE_KEYS.CURRENT_USER_ID,
    null,
    (v) => v === null || typeof v === 'string',
    storage
  )
  if (!userIdRead.ok) {
    data.currentUserId = null
    writeError = writeError || userIdRead.error
  } else if (userIdRead.missing) {
    data.currentUserId = null
    const writeResult = safeSetItem(STORAGE_KEYS.CURRENT_USER_ID, null, storage)
    if (!writeResult.ok) writeError = writeError || writeResult.error
  } else if (userIdRead.corrupted) {
    console.warn('[MediQueue] Corrupted current_user_id in LocalStorage reset to null.')
    warnings.push('Saved demo user session was invalid and has been reset.')
    data.currentUserId = null
    const writeResult = safeSetItem(STORAGE_KEYS.CURRENT_USER_ID, null, storage)
    if (!writeResult.ok) writeError = writeError || writeResult.error
  } else {
    data.currentUserId = userIdRead.value
  }

  return {
    data,
    warning: warnings.length > 0 ? warnings.join(' ') : null,
    error: writeError,
  }
}

export function getCurrentUserId(customStorage) {
  const storage = resolveStorage(customStorage)
  const result = safeReadItem(
    STORAGE_KEYS.CURRENT_USER_ID,
    null,
    (v) => v === null || typeof v === 'string',
    storage
  )
  return result.value
}

export function setCurrentUserId(userId, customStorage) {
  const storage = resolveStorage(customStorage)
  const normalized = typeof userId === 'string' && userId.length > 0 ? userId : null
  return safeSetItem(STORAGE_KEYS.CURRENT_USER_ID, normalized, storage)
}

export function readEntityCollection(storageKey, fallback = [], customStorage) {
  const storage = resolveStorage(customStorage)
  const result = safeReadItem(storageKey, fallback, Array.isArray, storage)
  return Array.isArray(result.value) ? result.value : fallback
}

/**
 * Status-aware collection read for rollback paths; distinguishes storage/corruption
 * failures from empty arrays so rollback never overwrites valid data with `[]`.
 */
export function readEntityCollectionResult(storageKey, fallback = [], customStorage) {
  const storage = resolveStorage(customStorage)
  const result = safeReadItem(storageKey, fallback, Array.isArray, storage)
  if (!result.ok || result.corrupted) {
    return {
      ok: false,
      data: null,
      error:
        result.error ||
        `Stored data for "${storageKey}" is corrupted and could not be read safely.`,
    }
  }
  return { ok: true, data: result.value, error: null }
}

export function saveEntityCollection(storageKey, items, customStorage) {
  if (!Array.isArray(items)) {
    return { ok: false, error: 'Entity collection must be an array.' }
  }
  const storage = resolveStorage(customStorage)
  return safeSetItem(storageKey, items, storage)
}

/**
 * Restores all `mediqueue:v1:*` entity collections to fresh fictional seed data.
 * Preserves `currentUserId` if that user exists in the seeded users; otherwise sets null.
 */
export function resetDemoData(customStorage) {
  const storage = resolveStorage(customStorage)
  const existingUserId = getCurrentUserId(storage)
  const seed = createSeedData()
  const preservedUserId = seed.users.some((user) => user.id === existingUserId)
    ? existingUserId
    : null

  const writes = [
    [STORAGE_KEYS.SCHEMA_VERSION, SCHEMA_VERSION],
    [STORAGE_KEYS.CURRENT_USER_ID, preservedUserId],
    ...ENTITY_KEY_MAP.map(([field, key]) => [key, seed[field]]),
  ]

  for (const [key, value] of writes) {
    const result = safeSetItem(key, value, storage)
    if (!result.ok) {
      return { ok: false, error: result.error, data: null }
    }
  }

  return {
    ok: true,
    error: null,
    data: {
      currentUserId: preservedUserId,
      ...seed,
    },
  }
}
