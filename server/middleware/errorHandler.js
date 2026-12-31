import { sendError } from '../utils/httpErrors.js'

export function notFoundMiddleware(req, res) {
  return sendError(
    res,
    404,
    `Route not found: ${req.method} ${req.originalUrl}`,
    'ROUTE_NOT_FOUND'
  )
}

export function errorHandler(err, _req, res, _next) {
  if (!err) {
    return sendError(res, 500, 'Unexpected server error.', 'INTERNAL_ERROR')
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, 400, 'Invalid JSON request payload.', 'INVALID_JSON')
  }

  if (err.name === 'AppError' || typeof err.statusCode === 'number') {
    const extra = err.rollbackError ? { rollbackError: err.rollbackError } : {}
    return sendError(res, err.statusCode || 500, err.message, err.code, extra)
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors ?? {})
      .map((item) => item.message)
      .filter(Boolean)
    return sendError(
      res,
      400,
      messages[0] || 'Request failed schema validation.',
      'VALIDATION_ERROR'
    )
  }

  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern ?? {})
    const fieldLabel = fields.length > 0 ? fields.join(', ') : 'record'
    return sendError(
      res,
      409,
      `A duplicate ${fieldLabel} already exists.`,
      'DUPLICATE_KEY'
    )
  }

  console.error('[MediQueue API Error]', err)
  return sendError(
    res,
    500,
    process.env.NODE_ENV === 'production'
      ? 'Internal server error.'
      : err.message || 'Internal server error.',
    'INTERNAL_ERROR'
  )
}
