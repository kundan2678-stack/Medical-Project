import { ClinicSettings } from '../models/index.js'
import { stripMongoFields } from '../utils/httpErrors.js'

export const DEFAULT_CLINIC_SETTINGS = {
  id: 'default',
  clinicName: 'MediQueue',
  tagline: 'Smart Clinic Appointment & Queue Management',
  supportEmail: '',
  supportPhone: '',
  emergencyPhone: '',
  address: '',
  city: '',
  openingHours: '',
  footerNote: '',
  privacyPolicyText: '',
  termsText: '',
}

export async function ensureClinicSettings() {
  const existing = await ClinicSettings.findOne({ id: 'default' }, { _id: 0 }).lean()
  if (existing) {
    return stripMongoFields(existing)
  }

  const created = await ClinicSettings.findOneAndUpdate(
    { id: 'default' },
    {
      $setOnInsert: {
        ...DEFAULT_CLINIC_SETTINGS,
        updatedAt: new Date().toISOString(),
      },
    },
    { upsert: true, new: true }
  ).lean()

  return stripMongoFields(created)
}

export async function getPublicClinicSettings() {
  return ensureClinicSettings()
}
