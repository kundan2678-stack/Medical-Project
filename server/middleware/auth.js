import { Doctor, Patient, User } from '../models/index.js'
import { verifyAuthToken } from '../utils/auth.js'
import { AppError, asyncHandler, stripMongoFields } from '../utils/httpErrors.js'

export function extractBearerToken(req) {
  const authHeader = req.headers?.authorization ?? ''
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null
  }
  const token = authHeader.slice(7).trim()
  return token || null
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req)
  if (!token) {
    throw new AppError(401, 'Authentication is required.', 'UNAUTHORIZED')
  }

  let decoded
  try {
    decoded = verifyAuthToken(token)
  } catch {
    throw new AppError(401, 'Your session has expired or is invalid. Please sign in again.', 'INVALID_TOKEN')
  }

  if (!decoded?.sub) {
    throw new AppError(401, 'Invalid authentication token.', 'INVALID_TOKEN')
  }

  const user = await User.findOne({ id: decoded.sub }, { _id: 0 }).lean()
  if (!user) {
    throw new AppError(401, 'Account associated with this session no longer exists.', 'UNAUTHORIZED')
  }

  if (!user.isActive) {
    throw new AppError(
      403,
      'Your account has been deactivated. Please contact the clinic administrator.',
      'ACCOUNT_DISABLED'
    )
  }

  req.user = {
    ...stripMongoFields(user),
    role: String(user.role).toUpperCase(),
  }
  req.auth = decoded
  next()
})

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req)
  if (!token) {
    req.user = null
    return next()
  }

  try {
    const decoded = verifyAuthToken(token)
    if (!decoded?.sub) {
      req.user = null
      return next()
    }
    const user = await User.findOne({ id: decoded.sub }, { _id: 0 }).lean()
    if (!user || !user.isActive) {
      req.user = null
      return next()
    }
    req.user = {
      ...stripMongoFields(user),
      role: String(user.role).toUpperCase(),
    }
    req.auth = decoded
  } catch {
    req.user = null
  }
  next()
})

export function requireRole(...allowedRoles) {
  const normalizedAllowed = allowedRoles.map((r) => String(r).toUpperCase())
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication is required.', 'UNAUTHORIZED'))
    }
    if (!normalizedAllowed.includes(String(req.user.role).toUpperCase())) {
      return next(
        new AppError(
          403,
          'You do not have permission to perform this action.',
          'FORBIDDEN'
        )
      )
    }
    return next()
  }
}

export async function resolveAuthenticatedPatient(user) {
  if (!user || String(user.role).toUpperCase() !== 'PATIENT') return null
  return Patient.findOne({ userId: user.id }, { _id: 0 }).lean()
}

export async function resolveAuthenticatedDoctor(user) {
  if (!user || String(user.role).toUpperCase() !== 'DOCTOR') return null
  if (user.doctorId) {
    const byId = await Doctor.findOne({ id: user.doctorId }, { _id: 0 }).lean()
    if (byId) return byId
  }
  return Doctor.findOne(
    { email: String(user.email).trim().toLowerCase() },
    { _id: 0 }
  ).lean()
}
