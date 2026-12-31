import { useState } from 'react'
import { Activity, Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/useApp'
import { Button, Modal } from '../common'

/**
 * Clinic footer dynamically powered by MongoDB ClinicSettings, with working
 * modals for Contact & Hours, Privacy Policy, and Terms of Use.
 */
function Footer({ compact = false }) {
  const { clinicSettings, currentUser } = useApp()
  const [activeInfoModal, setActiveInfoModal] = useState(null)

  const clinicName = clinicSettings?.clinicName?.trim() || 'MediQueue'
  const tagline =
    clinicSettings?.tagline?.trim() ||
    'Smart Clinic Appointment & Queue Management'
  const currentYear = new Date().getFullYear()

  const addressLine = [clinicSettings?.address, clinicSettings?.city]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean)
    .join(', ')
  const supportPhone = clinicSettings?.supportPhone?.trim() || ''
  const emergencyPhone = clinicSettings?.emergencyPhone?.trim() || ''
  const supportEmail = clinicSettings?.supportEmail?.trim() || ''
  const openingHours = clinicSettings?.openingHours?.trim() || ''
  const footerNote = clinicSettings?.footerNote?.trim() || ''

  const hasContactDetails = Boolean(
    addressLine || supportPhone || emergencyPhone || supportEmail || openingHours
  )

  const portalLinkFor = (role) => {
    if (currentUser && String(currentUser.role).toUpperCase() === role) {
      return `/${role.toLowerCase()}`
    }
    return '/login'
  }

  const renderPolicyModal = () => {
    if (!activeInfoModal) return null

    if (activeInfoModal === 'contact') {
      return (
        <div className="space-y-4 text-sm text-text-muted">
          <p className="font-semibold text-navy">{clinicName}</p>
          {hasContactDetails ? (
            <ul className="space-y-2.5">
              {addressLine && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{addressLine}</span>
                </li>
              )}
              {supportPhone && (
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>Reception: {supportPhone}</span>
                </li>
              )}
              {emergencyPhone && (
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-error" aria-hidden="true" />
                  <span>Urgent Desk: {emergencyPhone}</span>
                </li>
              )}
              {supportEmail && (
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{supportEmail}</span>
                </li>
              )}
              {openingHours && (
                <li className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                  <span>{openingHours}</span>
                </li>
              )}
            </ul>
          ) : (
            <p className="rounded-control border border-border bg-background p-3.5 text-xs">
              Clinic address, phone, email, and hours have not been configured by the
              administrator yet.
            </p>
          )}
        </div>
      )
    }

    if (activeInfoModal === 'privacy') {
      const customPrivacy = clinicSettings?.privacyPolicyText?.trim()
      return (
        <div className="space-y-3 text-sm leading-relaxed text-text-muted">
          {customPrivacy ? (
            <p className="whitespace-pre-line">{customPrivacy}</p>
          ) : (
            <>
              <p>
                {clinicName} collects only the contact, appointment, and queue token
                information required to coordinate outpatient scheduling and front-desk
                check-ins.
              </p>
              <p>
                Access to patient and operational records is restricted by authenticated
                role permissions across Patient, Doctor, Receptionist, and Administrator
                accounts.
              </p>
            </>
          )}
        </div>
      )
    }

    const customTerms = clinicSettings?.termsText?.trim()
    return (
      <div className="space-y-3 text-sm leading-relaxed text-text-muted">
        {customTerms ? (
          <p className="whitespace-pre-line">{customTerms}</p>
        ) : (
          <>
            <p>
              Appointments scheduled through {clinicName} are subject to clinician
              availability and clinic operating hours. Patients should arrive on time for
              check-in and queue token issuance.
            </p>
            <p>
              Staff accounts are provisioned strictly by authorized clinic administrators.
              Do not share account credentials with unauthorized users.
            </p>
          </>
        )}
      </div>
    )
  }

  const modalTitle =
    activeInfoModal === 'contact'
      ? 'Contact & Clinic Hours'
      : activeInfoModal === 'privacy'
        ? 'Privacy Policy'
        : 'Terms of Use'

  if (compact) {
    return (
      <>
        <footer className="mt-8 border-t border-border pt-4 text-xs text-text-muted">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-navy">
                &copy; {currentYear} {clinicName}
              </span>
              {footerNote && <span>· {footerNote}</span>}
              {supportPhone && <span>· {supportPhone}</span>}
              {supportEmail && <span>· {supportEmail}</span>}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveInfoModal('contact')}
                className="font-medium hover:text-primary cursor-pointer"
              >
                Contact &amp; Hours
              </button>
              <button
                type="button"
                onClick={() => setActiveInfoModal('privacy')}
                className="font-medium hover:text-primary cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setActiveInfoModal('terms')}
                className="font-medium hover:text-primary cursor-pointer"
              >
                Terms of Use
              </button>
            </div>
          </div>
        </footer>

        <Modal
          isOpen={Boolean(activeInfoModal)}
          onClose={() => setActiveInfoModal(null)}
          title={modalTitle}
          footer={
            <Button variant="outline" onClick={() => setActiveInfoModal(null)}>
              Close
            </Button>
          }
        >
          {renderPolicyModal()}
        </Modal>
      </>
    )
  }

  return (
    <>
      <footer className="border-t border-border bg-navy text-slate-300">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-control bg-primary text-white">
                  <Activity className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-display text-lg font-bold text-white">
                  {clinicName}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-400">{tagline}</p>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                Clinic Services
              </h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <a href="/#doctors-preview" className="transition-colors hover:text-white">
                    Find a Doctor
                  </a>
                </li>
                <li>
                  <a href="/#services" className="transition-colors hover:text-white">
                    Outpatient Workflows
                  </a>
                </li>
                <li>
                  <a href="/#how-it-works" className="transition-colors hover:text-white">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="/#why-mediqueue" className="transition-colors hover:text-white">
                    Clinic Capabilities
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                Portals &amp; Access
              </h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link
                    to={portalLinkFor('PATIENT')}
                    className="transition-colors hover:text-white"
                  >
                    Patient Portal
                  </Link>
                </li>
                <li>
                  <Link
                    to={portalLinkFor('DOCTOR')}
                    className="transition-colors hover:text-white"
                  >
                    Doctor Workspace
                  </Link>
                </li>
                <li>
                  <Link
                    to={portalLinkFor('RECEPTIONIST')}
                    className="transition-colors hover:text-white"
                  >
                    Reception Queue Desk
                  </Link>
                </li>
                <li>
                  <Link
                    to={portalLinkFor('ADMIN')}
                    className="transition-colors hover:text-white"
                  >
                    Clinic Administration
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                Contact &amp; Hours
              </h3>
              {hasContactDetails ? (
                <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
                  {addressLine && (
                    <li className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                      <span>{addressLine}</span>
                    </li>
                  )}
                  {supportPhone && (
                    <li className="flex items-center gap-2">
                      <Phone className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                      <span>{supportPhone}</span>
                    </li>
                  )}
                  {emergencyPhone && (
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                      <span>Urgent: {emergencyPhone}</span>
                    </li>
                  )}
                  {supportEmail && (
                    <li className="flex items-center gap-2">
                      <Mail className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                      <span>{supportEmail}</span>
                    </li>
                  )}
                  {openingHours && (
                    <li className="flex items-start gap-2">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                      <span>{openingHours}</span>
                    </li>
                  )}
                </ul>
              ) : (
                <p className="mt-3 text-xs leading-relaxed text-slate-400">
                  Clinic contact details and operating hours will appear here once configured
                  by a clinic administrator.
                </p>
              )}
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-4">
              <p>
                &copy; {currentYear} {clinicName}
              </p>
              {footerNote && <p className="text-slate-300">{footerNote}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveInfoModal('contact')}
                className="transition-colors hover:text-white cursor-pointer"
              >
                Contact &amp; Hours
              </button>
              <button
                type="button"
                onClick={() => setActiveInfoModal('privacy')}
                className="transition-colors hover:text-white cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setActiveInfoModal('terms')}
                className="transition-colors hover:text-white cursor-pointer"
              >
                Terms of Use
              </button>
            </div>
          </div>
        </div>
      </footer>

      <Modal
        isOpen={Boolean(activeInfoModal)}
        onClose={() => setActiveInfoModal(null)}
        title={modalTitle}
        footer={
          <Button variant="outline" onClick={() => setActiveInfoModal(null)}>
            Close
          </Button>
        }
      >
        {renderPolicyModal()}
      </Modal>
    </>
  )
}

export default Footer
