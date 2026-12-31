import { useId, useState } from 'react'
import { AlertCircle, CheckCircle2, Save, Settings } from 'lucide-react'
import { useApp } from '../../context/useApp'
import { normalizeEmail, validateClinicSettingsInput } from '../../utils/validation'
import {
  createClinicHelplineInputProps,
  createEmailInputProps,
} from '../../utils/formInputGuards'
import { Button, FormInput } from '../../components/common'
import AppShell from '../../components/layout/AppShell'

function ClinicSettingsForm({ initialSettings, onSave }) {
  const privacyId = useId()
  const privacyErrorId = useId()
  const termsId = useId()
  const termsErrorId = useId()

  const [clinicName, setClinicName] = useState(initialSettings?.clinicName ?? 'MediQueue')
  const [tagline, setTagline] = useState(initialSettings?.tagline ?? '')
  const [supportEmail, setSupportEmail] = useState(initialSettings?.supportEmail ?? '')
  const [supportPhone, setSupportPhone] = useState(initialSettings?.supportPhone ?? '')
  const [emergencyPhone, setEmergencyPhone] = useState(
    initialSettings?.emergencyPhone ?? ''
  )
  const [address, setAddress] = useState(initialSettings?.address ?? '')
  const [city, setCity] = useState(initialSettings?.city ?? '')
  const [openingHours, setOpeningHours] = useState(initialSettings?.openingHours ?? '')
  const [footerNote, setFooterNote] = useState(initialSettings?.footerNote ?? '')
  const [privacyPolicyText, setPrivacyPolicyText] = useState(
    initialSettings?.privacyPolicyText ?? ''
  )
  const [termsText, setTermsText] = useState(initialSettings?.termsText ?? '')

  const [saving, setSaving] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [feedback, setFeedback] = useState(null)

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (saving) return
    setFeedback(null)
    setFieldErrors({})

    const payload = {
      clinicName: clinicName.trim(),
      tagline: tagline.trim(),
      supportEmail: normalizeEmail(supportEmail),
      supportPhone: supportPhone.trim(),
      emergencyPhone: emergencyPhone.trim(),
      address: address.trim(),
      city: city.trim(),
      openingHours: openingHours.trim(),
      footerNote: footerNote.trim(),
      privacyPolicyText: privacyPolicyText.trim(),
      termsText: termsText.trim(),
    }
    const validation = validateClinicSettingsInput(payload)
    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors)
      setFeedback({ type: 'error', text: validation.error })
      return
    }

    setSaving(true)
    try {
      const result = await onSave(payload)
      if (!result.ok) {
        if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
          setFieldErrors(result.fieldErrors)
        }
        setFeedback({ type: 'error', text: result.error })
        return
      }
      setFeedback({
        type: 'success',
        text: 'Clinic settings saved and updated across public headers and footers.',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Settings className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-navy">
            Clinic Identity &amp; Footer Branding
          </h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            label="Clinic Name"
            value={clinicName}
            maxLength={80}
            onChange={(e) => {
              setClinicName(e.target.value)
              clearFieldError('clinicName')
            }}
            error={fieldErrors.clinicName}
            required
            placeholder="e.g., MediQueue Outpatient Clinic"
          />
          <FormInput
            label="Tagline"
            value={tagline}
            maxLength={140}
            onChange={(e) => {
              setTagline(e.target.value)
              clearFieldError('tagline')
            }}
            error={fieldErrors.tagline}
            placeholder="Short clinic subtitle"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormInput
            label="Support Email"
            placeholder="support@yourclinic.org"
            error={fieldErrors.supportEmail}
            {...createEmailInputProps(supportEmail, (val) => {
              setSupportEmail(val)
              clearFieldError('supportEmail')
            })}
          />
          <FormInput
            label="Reception Phone"
            placeholder="7–15 digits (e.g., 011-23456789)"
            error={fieldErrors.supportPhone}
            {...createClinicHelplineInputProps(supportPhone, (val) => {
              setSupportPhone(val)
              clearFieldError('supportPhone')
            })}
          />
          <FormInput
            label="Urgent / Emergency Phone"
            placeholder="Optional urgent helpline"
            error={fieldErrors.emergencyPhone}
            {...createClinicHelplineInputProps(emergencyPhone, (val) => {
              setEmergencyPhone(val)
              clearFieldError('emergencyPhone')
            })}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            label="Street Address"
            value={address}
            maxLength={160}
            onChange={(e) => {
              setAddress(e.target.value)
              clearFieldError('address')
            }}
            error={fieldErrors.address}
            placeholder="Optional street address"
          />
          <FormInput
            label="City / Region"
            value={city}
            maxLength={80}
            onChange={(e) => {
              setCity(e.target.value)
              clearFieldError('city')
            }}
            error={fieldErrors.city}
            placeholder="Optional city and postal region"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            label="Opening Hours"
            value={openingHours}
            maxLength={100}
            onChange={(e) => {
              setOpeningHours(e.target.value)
              clearFieldError('openingHours')
            }}
            error={fieldErrors.openingHours}
            placeholder="e.g., Mon–Sat · 08:00 AM – 06:00 PM"
          />
          <FormInput
            label="Footer Note"
            value={footerNote}
            maxLength={200}
            onChange={(e) => {
              setFooterNote(e.target.value)
              clearFieldError('footerNote')
            }}
            error={fieldErrors.footerNote}
            placeholder="Optional accreditation or patient desk note"
          />
        </div>
      </div>

      <div className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
        <h3 className="font-display text-base font-bold text-navy">
          Privacy Policy &amp; Terms Content
        </h3>
        <p className="text-xs text-text-muted">
          Displayed when visitors or staff open Privacy Policy or Terms of Use from the
          footer. Leave blank to display standard clinic policy copy.
        </p>

        <div className="space-y-1.5">
          <label
            htmlFor={privacyId}
            className="block text-sm font-medium text-text-primary"
          >
            Privacy Policy Text
          </label>
          <textarea
            id={privacyId}
            rows={4}
            maxLength={5000}
            value={privacyPolicyText}
            onChange={(e) => {
              setPrivacyPolicyText(e.target.value)
              clearFieldError('privacyPolicyText')
            }}
            aria-invalid={Boolean(fieldErrors.privacyPolicyText)}
            aria-describedby={fieldErrors.privacyPolicyText ? privacyErrorId : undefined}
            placeholder="Optional custom privacy policy..."
            className={`w-full rounded-control border bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted/70 focus:outline-none focus:ring-2 ${
              fieldErrors.privacyPolicyText
                ? 'border-error focus:border-error focus:ring-error/25'
                : 'border-border focus:border-primary focus:ring-primary/25'
            }`}
          />
          {fieldErrors.privacyPolicyText && (
            <p
              id={privacyErrorId}
              role="alert"
              className="text-xs font-medium text-error"
            >
              {fieldErrors.privacyPolicyText}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor={termsId} className="block text-sm font-medium text-text-primary">
            Terms of Use Text
          </label>
          <textarea
            id={termsId}
            rows={4}
            maxLength={5000}
            value={termsText}
            onChange={(e) => {
              setTermsText(e.target.value)
              clearFieldError('termsText')
            }}
            aria-invalid={Boolean(fieldErrors.termsText)}
            aria-describedby={fieldErrors.termsText ? termsErrorId : undefined}
            placeholder="Optional custom terms of service..."
            className={`w-full rounded-control border bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted/70 focus:outline-none focus:ring-2 ${
              fieldErrors.termsText
                ? 'border-error focus:border-error focus:ring-error/25'
                : 'border-border focus:border-primary focus:ring-primary/25'
            }`}
          />
          {fieldErrors.termsText && (
            <p id={termsErrorId} role="alert" className="text-xs font-medium text-error">
              {fieldErrors.termsText}
            </p>
          )}
        </div>
      </div>

      {feedback && (feedback.type !== 'error' || Object.keys(fieldErrors).length === 0) && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2 rounded-card border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-error/30 bg-error/10 text-error'
              : 'border-success/30 bg-success/10 text-navy'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" variant="primary" loading={saving} disabled={saving}>
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>Save Clinic Settings</span>
        </Button>
      </div>
    </form>
  )
}

/**
 * Admin Clinic Settings page (`/admin/settings`).
 */
function AdminSettingsPage() {
  const { clinicSettings, updateClinicSettings } = useApp()

  return (
    <AppShell title="Clinic Settings">
      <section className="rounded-card border border-border bg-surface p-5 shadow-card">
        <h2 className="font-display text-lg font-bold text-navy">
          Clinic Branding, Contact &amp; Legal Policies
        </h2>
        <p className="mt-0.5 text-sm text-text-muted">
          Configure public clinic details stored in MongoDB and reflected immediately
          across the footer, navigation bar, and sign-in portal.
        </p>
      </section>

      <ClinicSettingsForm
        key={clinicSettings?.updatedAt ?? 'default'}
        initialSettings={clinicSettings}
        onSave={updateClinicSettings}
      />
    </AppShell>
  )
}

export default AdminSettingsPage
