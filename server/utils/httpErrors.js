export class AppError extends Error {
  constructor(statusCode, message, code = undefined, fieldErrors = undefined) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

export function sendOk(res, data, statusCode = 200, extra = {}) {
  return res.status(statusCode).json({
    ok: true,
    data,
    ...extra,
  })
}

export function sendError(res, statusCode, error, code = undefined, extra = {}) {
  const payload = {
    ok: false,
    error,
    ...(code ? { code } : {}),
    ...extra,
  }
  return res.status(statusCode).json(payload)
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function stripMongoFields(doc) {
  if (!doc || typeof doc !== 'object') return doc
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc }
  delete plain._id
  delete plain.__v
  delete plain.passwordHash
  return plain
}

export function stripMongoList(docs = []) {
  return Array.isArray(docs) ? docs.map(stripMongoFields) : []
}
