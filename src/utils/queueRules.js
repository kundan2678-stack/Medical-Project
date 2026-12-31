export const ACTIVE_QUEUE_STATUSES = ['WAITING', 'CALLED', 'IN_CONSULTATION']

const ALLOWED_QUEUE_TRANSITIONS = {
  BOOKED: ['WAITING', 'CANCELLED'],
  WAITING: ['CALLED', 'IN_CONSULTATION', 'CANCELLED'],
  CALLED: ['IN_CONSULTATION', 'CANCELLED'],
  IN_CONSULTATION: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
}

/**
 * Extracts numeric sequence from a token code like "TOK-99" or "TOK-103".
 */
export function parseTokenSequence(tokenNumber) {
  if (typeof tokenNumber !== 'string') return Number.MAX_SAFE_INTEGER
  const match = tokenNumber.match(/(\d+)$/)
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER
}

/**
 * Sorts queue tokens by numeric token sequence ascending, tie-broken by `createdAt`.
 */
export function sortWaitingTokens(tokens = []) {
  return [...tokens].sort((a, b) => {
    const seqDiff = parseTokenSequence(a.tokenNumber) - parseTokenSequence(b.tokenNumber)
    if (seqDiff !== 0) return seqDiff
    return String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? ''))
  })
}

/**
 * Generates a unique sequential daily token number scoped to `(doctorId, queueDate)`.
 */
export function generateNextTokenNumber({
  doctorId,
  queueDate,
  queueTokens = [],
  doctors = [],
}) {
  const doctorIndex = doctors.findIndex((doc) => doc.id === doctorId)
  const baseNumber = doctorIndex >= 0 ? (doctorIndex + 1) * 100 : 900

  const sameDoctorDateTokens = queueTokens.filter(
    (token) => token.doctorId === doctorId && token.queueDate === queueDate
  )
  const existingNumbers = new Set(sameDoctorDateTokens.map((t) => t.tokenNumber))

  let maxSeq = baseNumber
  for (const token of sameDoctorDateTokens) {
    const seq = parseTokenSequence(token.tokenNumber)
    if (Number.isFinite(seq) && seq < Number.MAX_SAFE_INTEGER && seq > maxSeq) {
      maxSeq = seq
    }
  }

  let nextSeq = maxSeq + 1
  let candidate = `TOK-${String(nextSeq).padStart(3, '0')}`
  while (existingNumbers.has(candidate)) {
    nextSeq += 1
    candidate = `TOK-${String(nextSeq).padStart(3, '0')}`
  }

  return candidate
}

/**
 * Returns the next WAITING token for `(doctorId, queueDate)` ordered numerically.
 */
export function getNextWaitingToken({ doctorId, queueDate, queueTokens = [] }) {
  const waiting = queueTokens.filter(
    (token) =>
      token.doctorId === doctorId &&
      token.queueDate === queueDate &&
      token.status === 'WAITING'
  )
  const sorted = sortWaitingTokens(waiting)
  return sorted[0] ?? null
}

/**
 * Validates allowed status transitions and single-active CALLED / IN_CONSULTATION
 * invariant per `(doctorId, queueDate)`.
 */
export function validateQueueTransition({
  currentStatus,
  nextStatus,
  doctorId,
  queueDate,
  queueTokens = [],
  excludeTokenId = null,
}) {
  const allowed = ALLOWED_QUEUE_TRANSITIONS[currentStatus] ?? []
  if (!allowed.includes(nextStatus)) {
    return {
      ok: false,
      error: `Cannot move from "${currentStatus}" to "${nextStatus}".`,
    }
  }

  if (nextStatus === 'CALLED') {
    const activeConflict = queueTokens.find(
      (token) =>
        token.id !== excludeTokenId &&
        token.doctorId === doctorId &&
        token.queueDate === queueDate &&
        (token.status === 'CALLED' || token.status === 'IN_CONSULTATION')
    )
    if (activeConflict) {
      return {
        ok: false,
        error: `Finish or start token ${activeConflict.tokenNumber} (${activeConflict.status.replace('_', ' ')}) before calling the next patient.`,
      }
    }
  }

  if (nextStatus === 'IN_CONSULTATION') {
    const activeConsult = queueTokens.find(
      (token) =>
        token.id !== excludeTokenId &&
        token.doctorId === doctorId &&
        token.queueDate === queueDate &&
        token.status === 'IN_CONSULTATION'
    )
    if (activeConsult) {
      return {
        ok: false,
        error: `Complete consultation for ${activeConsult.tokenNumber} before starting another.`,
      }
    }
  }

  return { ok: true, error: null }
}
