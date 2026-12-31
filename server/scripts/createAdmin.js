import 'dotenv/config'
import {
  isValidStrictEmail,
  normalizeEmail,
  normalizePersonName,
  validatePasswordStrength,
  validatePersonName,
} from '../../src/utils/validation.js'
import { connectDB, disconnectDB } from '../config/db.js'
import { User } from '../models/index.js'
import { hashPassword, validatePasswordBytes } from '../utils/auth.js'
import { createEntityId } from '../utils/idGenerator.js'

function readArg(flagName) {
  const prefix = `--${flagName}=`
  const hit = process.argv.find((arg) => arg.startsWith(prefix))
  return hit ? hit.slice(prefix.length) : ''
}

async function run() {
  const rawName = readArg('name') || process.env.ADMIN_NAME || ''
  const name = normalizePersonName(rawName)
  const email = normalizeEmail(readArg('email') || process.env.ADMIN_EMAIL || '')
  const password = readArg('password') || process.env.ADMIN_PASSWORD || ''

  const nameCheck = validatePersonName(rawName, 'ADMIN_NAME')
  if (!nameCheck.ok) {
    console.error(`[create-admin] ${nameCheck.error}`)
    process.exitCode = 1
    return
  }

  if (!isValidStrictEmail(email)) {
    console.error('[create-admin] ADMIN_EMAIL (or --email=...) must be a valid email address.')
    process.exitCode = 1
    return
  }

  const strengthCheck = validatePasswordStrength(password)
  if (!strengthCheck.ok) {
    console.error(`[create-admin] ADMIN_PASSWORD error: ${strengthCheck.error}`)
    process.exitCode = 1
    return
  }

  const pwdCheck = validatePasswordBytes(password)
  if (!pwdCheck.ok) {
    console.error(`[create-admin] ADMIN_PASSWORD error: ${pwdCheck.error}`)
    process.exitCode = 1
    return
  }

  await connectDB()
  try {
    const existingAdmin = await User.findOne({ role: 'ADMIN' }, { _id: 0 }).lean()
    if (existingAdmin) {
      console.error(
        `[create-admin] Refusing to overwrite: an administrator account (${existingAdmin.email}) already exists.`
      )
      process.exitCode = 1
      return
    }

    const existingEmail = await User.findOne({ email }, { _id: 0 }).lean()
    if (existingEmail) {
      console.error(
        `[create-admin] Refusing to overwrite: email ${email} is already registered to another user.`
      )
      process.exitCode = 1
      return
    }

    const passwordHash = await hashPassword(password)
    const nowIso = new Date().toISOString()

    await User.create({
      id: createEntityId('usr'),
      name,
      email,
      passwordHash,
      role: 'ADMIN',
      doctorId: null,
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    })

    console.info(`[create-admin] Created initial ADMIN account for ${email}.`)
  } finally {
    await disconnectDB()
  }
}

run().catch((err) => {
  console.error('[create-admin] Failed:', err.message)
  process.exit(1)
})
