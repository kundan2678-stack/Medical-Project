import { MAX_EMAIL_LENGTH, MAX_PERSON_NAME_LENGTH } from './validation.js'

const BLOCKED_INT_KEYS = new Set(['-', '+', 'e', 'E', '.'])
const PERSON_NAME_CHAR_PATTERN = /^[A-Za-z\s.'-]$/
const PERSON_NAME_DISALLOWED_PATTERN = /[^A-Za-z\s.'-]/g

const NAVIGATION_AND_CONTROL_KEYS = new Set([
  'Backspace',
  'Delete',
  'Tab',
  'Enter',
  'Escape',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'Dead',
])

function isControlOrShortcutKey(event) {
  return (
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    NAVIGATION_AND_CONTROL_KEYS.has(event.key) ||
    event.key.length > 1
  )
}

/**
 * Shared input props and event guards for strict whole-number inputs (`min..max`).
 */
export function createStrictIntegerInputProps(
  value,
  onValueChange,
  { min = 1, max = 120, maxLength = 3 } = {}
) {
  const allowZero = min === 0
  const pattern = allowZero ? /^(0|[1-9]\d*)$/ : /^[1-9]\d*$/

  return {
    type: 'number',
    min,
    max,
    step: 1,
    maxLength,
    inputMode: 'numeric',
    value,
    onKeyDown: (event) => {
      if (BLOCKED_INT_KEYS.has(event.key)) {
        event.preventDefault()
        return
      }
      if (event.key === 'ArrowDown') {
        const currentValue = event.currentTarget?.value ?? value
        const numeric = Number(currentValue)
        if (!Number.isFinite(numeric) || numeric <= min) {
          event.preventDefault()
        }
      }
    },
    onPaste: (event) => {
      const pasted = event.clipboardData?.getData('text') ?? ''
      if (!pattern.test(pasted) || Number(pasted) > max) {
        event.preventDefault()
      }
    },
    onWheel: (event) => {
      event.currentTarget?.blur?.()
    },
    onChange: (event) => {
      if (event.target?.validity?.badInput) {
        return
      }
      const nextValue = event.target?.value ?? ''
      if (nextValue === '') {
        onValueChange('')
        return
      }
      if (pattern.test(nextValue) && Number(nextValue) <= max) {
        onValueChange(nextValue)
      }
    },
  }
}

/**
 * Shared input props & typing/paste guards for person names (`^[A-Za-z][A-Za-z\s.'-]{1,59}$`).
 * Allows internal spaces and doctor prefix `"Dr."`, while blocking digits and symbols.
 */
export function createPersonNameInputProps(value, onValueChange) {
  return {
    maxLength: MAX_PERSON_NAME_LENGTH,
    value,
    onKeyDown: (event) => {
      if (isControlOrShortcutKey(event)) return
      if (!PERSON_NAME_CHAR_PATTERN.test(event.key)) {
        event.preventDefault()
      }
    },
    onPaste: (event) => {
      const pasted = event.clipboardData?.getData('text') ?? ''
      const normalizedPaste = pasted.replace(/\r?\n/g, ' ')
      if (PERSON_NAME_DISALLOWED_PATTERN.test(normalizedPaste)) {
        event.preventDefault()
      }
    },
    onChange: (event) => {
      const raw = event.target?.value ?? ''
      const sanitized = raw
        .replace(PERSON_NAME_DISALLOWED_PATTERN, '')
        .replace(/^\s+/, '')
        .replace(/\s{2,}/g, ' ')
        .slice(0, MAX_PERSON_NAME_LENGTH)
      onValueChange(sanitized)
    },
  }
}

/**
 * Shared input props & whitespace guards for email inputs (max 254 chars, no spaces).
 */
export function createEmailInputProps(value, onValueChange) {
  return {
    type: 'email',
    maxLength: MAX_EMAIL_LENGTH,
    value,
    onKeyDown: (event) => {
      if (event.key === ' ') {
        event.preventDefault()
      }
    },
    onChange: (event) => {
      const next = (event.target?.value ?? '').replace(/\s+/g, '').slice(0, MAX_EMAIL_LENGTH)
      onValueChange(next)
    },
  }
}

/**
 * Shared input props & paste sanitizer for strict 10-digit Indian mobile numbers (`^[6-9]\d{9}$`).
 * Strips spaces/hyphens and an optional leading `+91` or `0` on paste only when the resulting
 * mobile number is exactly 10 digits.
 */
export function normalizeIndianMobilePaste(pastedText, currentValue = '', selectionStart, selectionEnd) {
  const compact = String(pastedText ?? '').replace(/[\s\-()]/g, '')
  if (/^\+91(\d{10})$/.test(compact)) {
    return compact.slice(3)
  }
  if (/^0(\d{10})$/.test(compact)) {
    return compact.slice(1)
  }
  const pastedDigits = compact.replace(/\D/g, '')
  if (!pastedDigits) {
    return null
  }
  const base = String(currentValue ?? '')
  const start = typeof selectionStart === 'number' ? selectionStart : base.length
  const end = typeof selectionEnd === 'number' ? selectionEnd : base.length
  return `${base.slice(0, start)}${pastedDigits}${base.slice(end)}`
    .replace(/\D/g, '')
    .slice(0, 10)
}

export function createIndianMobileInputProps(value, onValueChange) {
  return {
    type: 'tel',
    inputMode: 'numeric',
    maxLength: 10,
    value,
    onKeyDown: (event) => {
      if (isControlOrShortcutKey(event)) return
      if (!/^\d$/.test(event.key)) {
        event.preventDefault()
      }
    },
    onPaste: (event) => {
      const pasted = event.clipboardData?.getData('text') ?? ''
      event.preventDefault()
      const input = event.currentTarget
      const nextDigits = normalizeIndianMobilePaste(
        pasted,
        value,
        input?.selectionStart,
        input?.selectionEnd
      )
      if (nextDigits !== null) {
        onValueChange(nextDigits)
      }
    },
    onChange: (event) => {
      const digitsOnly = (event.target?.value ?? '').replace(/\D/g, '').slice(0, 10)
      onValueChange(digitsOnly)
    },
  }
}

/**
 * Shared input props for optional clinic helpline/landline fields (7-15 digits, optional +, space, hyphen).
 */
export function createClinicHelplineInputProps(value, onValueChange) {
  return {
    type: 'tel',
    inputMode: 'tel',
    maxLength: 20,
    value,
    onKeyDown: (event) => {
      if (isControlOrShortcutKey(event)) return
      if (!/^[0-9+\s-]$/.test(event.key)) {
        event.preventDefault()
        return
      }
      if (event.key === '+') {
        const start = event.currentTarget?.selectionStart ?? 0
        if (start !== 0 || String(value ?? '').includes('+')) {
          event.preventDefault()
        }
      }
    },
    onChange: (event) => {
      const raw = (event.target?.value ?? '').replace(/[^\d+\s-]/g, '')
      const hasLeadingPlus = raw.startsWith('+')
      const cleanedBody = raw.replace(/\+/g, '')
      onValueChange(`${hasLeadingPlus ? '+' : ''}${cleanedBody}`.slice(0, 20))
    },
  }
}
