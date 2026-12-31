import express from 'express'
import {
  normalizeEmail,
  validateClinicSettingsInput,
} from '../../src/utils/validation.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { ClinicSettings } from '../models/index.js'
import {
  DEFAULT_CLINIC_SETTINGS,
  ensureClinicSettings,
  getPublicClinicSettings,
} from '../services/settingsService.js'
import { AppError, asyncHandler, sendOk, stripMongoFields } from '../utils/httpErrors.js'

const router = express.Router()

router.get(
  '/public',
  asyncHandler(async (_req, res) => {
    const settings = await getPublicClinicSettings()
    return sendOk(res, settings)
  })
)

router.put(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const body = req.body ?? {}
    await ensureClinicSettings()

    const rawPayload = {
      clinicName: body.clinicName === undefined ? '' : body.clinicName,
      tagline: body.tagline === undefined ? '' : body.tagline,
      supportEmail: body.supportEmail === undefined ? '' : body.supportEmail,
      supportPhone: body.supportPhone === undefined ? '' : body.supportPhone,
      emergencyPhone: body.emergencyPhone === undefined ? '' : body.emergencyPhone,
      address: body.address === undefined ? '' : body.address,
      city: body.city === undefined ? '' : body.city,
      openingHours: body.openingHours === undefined ? '' : body.openingHours,
      footerNote: body.footerNote === undefined ? '' : body.footerNote,
      privacyPolicyText:
        body.privacyPolicyText === undefined ? '' : body.privacyPolicyText,
      termsText: body.termsText === undefined ? '' : body.termsText,
    }

    const validation = validateClinicSettingsInput(rawPayload)
    if (!validation.ok) {
      throw new AppError(
        400,
        validation.error,
        'VALIDATION_ERROR',
        validation.fieldErrors
      )
    }

    const payload = {
      clinicName: rawPayload.clinicName.trim(),
      tagline: rawPayload.tagline.trim(),
      supportEmail: normalizeEmail(rawPayload.supportEmail),
      supportPhone: rawPayload.supportPhone.trim(),
      emergencyPhone: rawPayload.emergencyPhone.trim(),
      address: rawPayload.address.trim(),
      city: rawPayload.city.trim(),
      openingHours: rawPayload.openingHours.trim(),
      footerNote: rawPayload.footerNote.trim(),
      privacyPolicyText: rawPayload.privacyPolicyText.trim(),
      termsText: rawPayload.termsText.trim(),
    }

    const updated = await ClinicSettings.findOneAndUpdate(
      { id: 'default' },
      {
        $set: {
          ...payload,
          tagline: payload.tagline || DEFAULT_CLINIC_SETTINGS.tagline,
          updatedAt: new Date().toISOString(),
        },
      },
      { upsert: true, new: true }
    ).lean()

    return sendOk(res, stripMongoFields(updated))
  })
)

export default router
