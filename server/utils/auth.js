import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { getJwtSecret } from '../config/env.js'

export const BCRYPT_COST = 10

export function validatePasswordBytes(password) {
  if (typeof password !== 'string') {
    return { ok: false, error: 'Password is required.' }
  }
  const byteLength = Buffer.byteLength(password, 'utf8')
  if (byteLength < 8) {
    return { ok: false, error: 'Password must be at least 8 characters.' }
  }
  if (byteLength > 72) {
    return { ok: false, error: 'Password is too long.' }
  }
  return { ok: true, error: null }
}

export async function hashPassword(password) {
  const check = validatePasswordBytes(password)
  if (!check.ok) {
    throw new Error(check.error)
  }
  return bcrypt.hash(password, BCRYPT_COST)
}

export async function verifyPassword(password, passwordHash) {
  if (typeof password !== 'string' || typeof passwordHash !== 'string' || !passwordHash) {
    return false
  }
  return bcrypt.compare(password, passwordHash)
}

export function signAuthToken(user, env = process.env) {
  const payload = {
    sub: user.id,
    role: String(user.role).toUpperCase(),
    email: user.email,
    doctorId: user.doctorId ?? null,
  }
  return jwt.sign(payload, getJwtSecret(env), {
    expiresIn: env.JWT_EXPIRES_IN || '7d',
  })
}

export function verifyAuthToken(token, env = process.env) {
  return jwt.verify(token, getJwtSecret(env))
}
