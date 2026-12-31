import { useState } from 'react'
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  HeartPulse,
  Info,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Ticket,
  TrendingUp,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react'
import { Button, Modal, StatusBadge } from '../../components/common'
import Footer from '../../components/layout/Footer'
import PublicNavbar from '../../components/layout/PublicNavbar'

const TEASER_DOCTORS = [
  {
    id: 'doc-preview-1',
    name: 'Dr. Aarav Mehta',
    specialty: 'Cardiology',
    experience: '12 yrs experience',
    fee: '$80',
    status: 'ACTIVE',
    initials: 'AM',
    sampleSlots: ['10:30 AM', '11:00 AM', '02:15 PM'],
  },
  {
    id: 'doc-preview-2',
    name: 'Dr. Elena Vance',
    specialty: 'Pediatrics',
    experience: '9 yrs experience',
    fee: '$65',
    status: 'ACTIVE',
    initials: 'EV',
    sampleSlots: ['09:45 AM', '11:30 AM', '03:00 PM'],
  },
  {
    id: 'doc-preview-3',
    name: 'Dr. Omar Farooq',
    specialty: 'Orthopedics',
    experience: '14 yrs experience',
    fee: '$90',
    status: 'ACTIVE',
    initials: 'OF',
    sampleSlots: ['10:00 AM', '01:30 PM', '04:00 PM'],
  },
  {
    id: 'doc-preview-4',
    name: 'Dr. Maya Kapoor',
    specialty: 'Dermatology',
    experience: '7 yrs experience',
    fee: '$70',
    status: 'INACTIVE',
    initials: 'MK',
    sampleSlots: ['10:30 AM', '12:00 PM', '03:30 PM'],
  },
]

const SERVICES = [
  {
    icon: CalendarCheck,
    title: 'Smart Appointment Booking',
    description:
      'Patients browse doctors by specialty, pick open time slots, and prevent duplicate bookings automatically.',
    accent: 'bg-primary/10 text-primary',
    previewLabel: 'Slot Guard · Zero Double-Bookings',
  },
  {
    icon: Ticket,
    title: 'Daily Queue Token Tracking',
    description:
      'Receptionists generate doctor-wise daily tokens at check-in so waiting rooms stay calm and transparent.',
    accent: 'bg-secondary/10 text-secondary',
    previewLabel: 'Tokens · TOK-101, TOK-102...',
  },
  {
    icon: Stethoscope,
    title: 'Doctor Schedule Control',
    description:
      'Clinicians view today’s ordered queue, call the next waiting patient, and complete visits in one click.',
    accent: 'bg-accent/10 text-accent',
    previewLabel: 'Desk · Call Next & Complete',
  },
  {
    icon: ClipboardList,
    title: 'Centralized Clinic Overview',
    description:
      'Administrators monitor daily appointment activity, active doctors, and department demand without paper logs.',
    accent: 'bg-info/10 text-info',
    previewLabel: 'Admin · Live Dept & Load KPIs',
  },
]

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: UserCog,
    badgeClass: 'bg-primary/10 text-primary',
    title: 'Select Your Demo Role',
    description:
      'Enter as a Patient, Doctor, Receptionist, or Clinic Admin using fictional demonstration accounts.',
    pills: ['Patient', 'Doctor', 'Reception', 'Admin'],
  },
  {
    step: '02',
    icon: CalendarCheck,
    badgeClass: 'bg-secondary/10 text-secondary',
    title: 'Pick a Doctor & Slot',
    description:
      'Patients choose a department, review doctor availability, and reserve an open clinic slot.',
    pills: ['10:30 AM · Open', 'Confirmed'],
  },
  {
    step: '03',
    icon: Ticket,
    badgeClass: 'bg-warning/10 text-warning',
    title: 'Check In & Get a Token',
    description:
      'Reception checks in arrived and walk-in patients, assigning a sequential daily queue token.',
    pills: ['TOK-017', 'Waiting Queue'],
  },
  {
    step: '04',
    icon: Activity,
    badgeClass: 'bg-success/10 text-success',
    title: 'Track Real-Time Status',
    description:
      'Statuses stay synced from Booked and Waiting through Called, In Consultation, and Completed.',
    isStatusFlow: true,
  },
]

const WHY_MEDIQUEUE = [
  {
    icon: Clock,
    title: 'Shorter Lobby Uncertainty',
    description: 'Clear queue tokens replace guesswork and repeated trips to the front desk.',
  },
  {
    icon: ShieldCheck,
    title: 'Conflict-Free Scheduling',
    description: 'Slot validation prevents overlapping appointments for the same doctor and time.',
  },
  {
    icon: Users,
    title: 'Four Role-Focused Views',
    description: 'Every team member sees only the tools relevant to their clinic workflow.',
  },
  {
    icon: Sparkles,
    title: 'Clean, Accessible UI',
    description: 'Responsive mobile-to-desktop layouts with clear status badges and readable contrast.',
  },
]

/**
 * Responsive public landing page covering all 8 Module 1 sections.
 */
function LandingPage({ onNavigateLogin }) {
  const [demoModalOpen, setDemoModalOpen] = useState(false)
  const [selectedSlotsByDoctor, setSelectedSlotsByDoctor] = useState({})

  const handleDemoAction = () => {
    if (onNavigateLogin) {
      onNavigateLogin()
      return
    }
    setDemoModalOpen(true)
  }

  const handleSelectPreviewSlot = (doctorId, slot) => {
    setSelectedSlotsByDoctor((prev) => ({
      ...prev,
      [doctorId]: prev[doctorId] === slot ? null : slot,
    }))
  }

  return (
    <div
      id="top"
      className="min-h-screen bg-background bg-[radial-gradient(ellipse_at_top_left,rgba(37,99,235,0.08),transparent_45%),radial-gradient(ellipse_at_top_right,rgba(20,184,166,0.09),transparent_45%)] text-text-primary"
    >
      <PublicNavbar onDemoLoginClick={handleDemoAction} />

      <main>
        {/* Hero Section */}
        <section className="relative overflow-x-clip pb-10 pt-8 sm:pt-10 lg:pb-16 lg:pt-14">
          {/* Subtle atmospheric clinical wave & dot backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <svg
              className="absolute left-1/2 top-6 h-[420px] w-[1440px] -translate-x-1/2 text-accent/20"
              viewBox="0 0 1440 420"
              fill="none"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="mq-wave-1" x1="0" y1="0" x2="1440" y2="320" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.14" />
                  <stop offset="50%" stopColor="#0EA5E9" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.16" />
                </linearGradient>
                <linearGradient id="mq-wave-2" x1="0" y1="260" x2="1440" y2="80" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.12" />
                  <stop offset="55%" stopColor="#2563EB" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.08" />
                </linearGradient>
              </defs>
              <path
                d="M-60 285C220 205 420 350 740 235C1030 130 1240 235 1500 130"
                stroke="url(#mq-wave-1)"
                strokeWidth="2"
              />
              <path
                d="M-60 325C250 245 480 390 790 265C1080 150 1270 275 1500 175"
                stroke="url(#mq-wave-2)"
                strokeWidth="1.5"
              />
            </svg>
          </div>

          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-secondary/25 bg-surface/90 px-3.5 py-1.5 text-xs font-semibold text-teal-700 shadow-xs backdrop-blur-xs">
                <span className="h-2 w-2 rounded-full bg-secondary" aria-hidden="true" />
                <HeartPulse className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
                <span>Smart Clinic Appointment &amp; Queue Management</span>
              </div>

              <h1 className="font-display text-3xl font-extrabold tracking-tight text-navy sm:text-4xl lg:text-[44px] lg:leading-[1.12]">
                <span className="block">Your Health,</span>
                <span className="bg-gradient-to-r from-primary via-accent to-teal-600 bg-clip-text text-transparent">
                  Our Priority
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-text-muted">
                One calm workflow for patients to book slots and for clinics to manage
                daily queues, tokens, and consultations—without paper registers or
                phone tag.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleDemoAction}
                  className="bg-gradient-to-r from-primary to-blue-700 shadow-md shadow-primary/20 hover:from-primary/95 hover:to-blue-800"
                >
                  <span>Book Appointment</span>
                  <ArrowRight className="ml-1 inline h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={handleDemoAction}
                  className="bg-surface/90 shadow-xs backdrop-blur-xs hover:bg-surface"
                >
                  Find Doctors
                </Button>
              </div>

              <p className="flex items-start gap-2 rounded-control border border-border/80 bg-surface/80 px-3.5 py-2.5 text-xs text-text-muted shadow-xs backdrop-blur-xs">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-navy">Demo Notice:</strong>{' '}
                  Both actions open the Demo Role Selector (<code className="font-mono">/login</code>).
                  All clinic records use fictional browser-local data.
                </span>
              </p>
            </div>

            <div className="relative lg:col-span-6 lg:px-4">
              {/* Top-left floating metric chip on sm+ screens, stacked cleanly on mobile */}
              <div className="mb-3 inline-flex items-center gap-2 rounded-control border border-border/80 bg-surface/95 px-3 py-1.5 text-xs font-medium text-navy shadow-[0_8px_20px_rgba(15,23,42,0.08)] backdrop-blur-md sm:absolute sm:-top-4 sm:left-0 sm:z-10 sm:mb-0">
                <span className="text-text-muted">Avg Wait:</span>
                <span className="font-display font-bold text-navy">8 min</span>
                <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold text-teal-700">
                  <TrendingUp className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
                  +12%
                </span>
              </div>

              <div className="rounded-section border border-white/90 bg-white/75 p-5 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.09)] ring-1 ring-border/75 backdrop-blur-md sm:p-6">
                <div className="flex items-center justify-between border-b border-border/80 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                      Sample Clinic Queue
                    </p>
                    <h2 className="font-display text-base font-bold text-navy">
                      Morning Outpatient Desk
                    </h2>
                  </div>
                  <StatusBadge status="ACTIVE" size="sm" />
                </div>

                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between gap-3 rounded-card border border-border/80 bg-surface/95 p-3.5 shadow-xs">
                    <div>
                      <p className="font-mono text-xs font-semibold text-primary">
                        TOK-014 · 09:30 AM
                      </p>
                      <p className="text-sm font-semibold text-navy">
                        Dr. Aarav Mehta · Cardiology
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <StatusBadge status="IN_CONSULTATION" size="sm" />
                      <svg
                        viewBox="0 0 88 14"
                        className="h-3.5 w-20 text-secondary"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M1 8H24L29 3L34 12L39 2L44 11L49 6L53 8H87"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-card border border-border/80 bg-surface/95 p-3.5 shadow-xs">
                    <div>
                      <p className="font-mono text-xs font-semibold text-primary">
                        TOK-015 · 09:45 AM
                      </p>
                      <p className="text-sm font-semibold text-navy">
                        Dr. Elena Vance · Pediatrics
                      </p>
                    </div>
                    <StatusBadge status="CALLED" size="sm" />
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-card border border-border/80 bg-surface/95 p-3.5 shadow-xs">
                    <div>
                      <p className="font-mono text-xs font-semibold text-primary">
                        TOK-016 · 10:00 AM
                      </p>
                      <p className="text-sm font-semibold text-navy">
                        Dr. Omar Farooq · Orthopedics
                      </p>
                    </div>
                    <StatusBadge status="WAITING" size="sm" />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-control bg-navy px-4 py-3 text-xs text-slate-200 shadow-inner">
                  <span>4 Demo Roles Ready</span>
                  <span className="font-mono text-secondary">Patient · Doctor · Staff · Admin</span>
                </div>
              </div>

              {/* Bottom-right floating sync chip on sm+ screens, aligned right on mobile */}
              <div className="mt-3 flex justify-end sm:absolute sm:-bottom-4 sm:right-0 sm:z-10 sm:mt-0">
                <div className="inline-flex items-center gap-2 rounded-control border border-border/80 bg-surface/95 px-3 py-1.5 text-xs font-medium text-navy shadow-[0_8px_20px_rgba(15,23,42,0.08)] backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-secondary" aria-hidden="true" />
                  <span>Live Sync · 4 Depts Active</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Healthcare Introduction Section */}
        <section className="mx-auto max-w-6xl px-4 pb-12 pt-4 sm:px-6 lg:pb-16 lg:pt-6">
          <div className="grid gap-8 rounded-section border border-border/80 bg-surface/95 p-6 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.06)] sm:p-8 lg:grid-cols-2 lg:items-center">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                Why Modern Clinics Switch
              </p>
              <h2 className="font-display text-2xl font-bold text-navy sm:text-[28px]">
                Replace Paper Registers &amp; Phone Tag with One Calm Workflow
              </h2>
              <p className="text-sm leading-relaxed text-text-muted">
                Small and mid-sized clinics often struggle with overlapping bookings,
                unknown doctor availability, and crowded waiting rooms. MediQueue connects
                patients, receptionists, doctors, and clinic administrators around a single
                source of appointment and queue status.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="relative overflow-hidden rounded-card border border-border/80 bg-background p-4">
                <div className="flex items-start justify-between gap-2">
                  <CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" />
                  <svg
                    viewBox="0 0 56 24"
                    className="h-6 w-14 text-success/65"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 19L18 13L29 15L50 4"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="50" cy="4" r="2.5" fill="currentColor" />
                  </svg>
                </div>
                <h3 className="mt-2 font-display text-sm font-bold text-navy">
                  Live Status Clarity
                </h3>
                <p className="mt-1 text-xs text-text-muted">
                  Everyone sees Booked, Waiting, Called, In Consultation, and Completed states.
                </p>
              </div>
              <div className="relative overflow-hidden rounded-card border border-border/80 bg-background p-4">
                <div className="flex items-start justify-between gap-2">
                  <UserCheck className="h-5 w-5 text-primary" aria-hidden="true" />
                  <svg
                    viewBox="0 0 56 24"
                    className="h-6 w-14 text-primary/55"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M8 12H26M26 12C33 12 34 6 44 6M26 12C33 12 34 18 44 18"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                    />
                    <circle cx="8" cy="12" r="2.5" fill="currentColor" />
                    <circle cx="44" cy="6" r="2.5" fill="#14B8A6" />
                    <circle cx="44" cy="18" r="2.5" fill="currentColor" />
                  </svg>
                </div>
                <h3 className="mt-2 font-display text-sm font-bold text-navy">
                  Walk-In &amp; Scheduled Sync
                </h3>
                <p className="mt-1 text-xs text-text-muted">
                  Reception checks in pre-booked visits and walk-ins into the same daily queue.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Doctor Preview Teaser Section */}
        <section
          id="doctors-preview"
          className="scroll-mt-24 border-y border-border/80 bg-surface/90 py-12 backdrop-blur-xs lg:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Doctor Directory Preview
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-navy sm:text-[28px]">
                  Fictional Clinic Specialists
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm text-text-muted">
                  Preview our sample clinic roster below. Full search, specialty filters, and
                  slot booking are available after selecting the Patient demo role.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={handleDemoAction}>
                Open Demo Login
              </Button>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {TEASER_DOCTORS.map((doctor) => {
                const isInactive = doctor.status !== 'ACTIVE'
                const selectedSlot = isInactive ? null : selectedSlotsByDoctor[doctor.id]

                return (
                  <article
                    key={doctor.id}
                    className="flex flex-col justify-between rounded-card border border-border bg-background p-5 transition-shadow hover:shadow-card"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex h-11 w-11 items-center justify-center rounded-control bg-primary/10 font-display text-sm font-bold text-primary">
                          {doctor.initials}
                        </div>
                        <StatusBadge status={doctor.status} size="sm" />
                      </div>
                      <h3 className="mt-4 font-display text-base font-bold text-navy">
                        {doctor.name}
                      </h3>
                      <p className="text-xs font-medium text-secondary">{doctor.specialty}</p>
                      <p className="mt-2 text-xs text-text-muted">{doctor.experience}</p>

                      <div className="mt-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                            Sample Slots
                          </span>
                          {isInactive && (
                            <span className="text-[11px] font-medium text-amber-700">
                              Currently Unavailable
                            </span>
                          )}
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {doctor.sampleSlots.map((slot) => {
                            const isSelected = selectedSlot === slot
                            return (
                              <button
                                key={slot}
                                type="button"
                                disabled={isInactive}
                                aria-pressed={!isInactive ? isSelected : undefined}
                                onClick={() => handleSelectPreviewSlot(doctor.id, slot)}
                                className={`rounded-sm-token border px-2 py-1 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                                  isInactive
                                    ? 'cursor-not-allowed border-border bg-surface/60 text-text-muted/60 opacity-70'
                                    : isSelected
                                      ? 'cursor-pointer border-primary bg-primary text-white shadow-xs'
                                      : 'cursor-pointer border-border bg-surface text-text-primary hover:border-primary/50 hover:text-primary'
                                }`}
                              >
                                {slot}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                      <span className="font-mono text-sm font-semibold text-navy">
                        {doctor.fee}
                      </span>
                      <Button
                        variant={selectedSlot ? 'primary' : 'ghost'}
                        size="sm"
                        disabled={isInactive}
                        onClick={handleDemoAction}
                        title={isInactive ? 'Currently Unavailable' : undefined}
                      >
                        {isInactive
                          ? 'Unavailable'
                          : selectedSlot
                            ? `Book ${selectedSlot} (Demo)`
                            : 'Book Demo'}
                      </Button>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        {/* Healthcare Services Section */}
        <section id="services" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-12 sm:px-6 lg:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Healthcare Services
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-navy sm:text-[28px]">
              Built for Every Step of a Clinic Visit
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((service) => {
              const Icon = service.icon
              return (
                <div
                  key={service.title}
                  className="flex flex-col justify-between rounded-card border border-border bg-surface p-5 shadow-card"
                >
                  <div>
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-control ${service.accent}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-navy">
                      {service.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-text-muted">
                      {service.description}
                    </p>
                  </div>
                  <div className="mt-4 border-t border-border pt-3">
                    <span className="inline-flex items-center rounded-sm-token border border-border bg-background px-2.5 py-1 font-mono text-[11px] font-medium text-text-muted">
                      {service.previewLabel}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* How MediQueue Works Section */}
        <section
          id="how-it-works"
          className="scroll-mt-24 border-y border-border/80 bg-surface/90 py-12 backdrop-blur-xs lg:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                  How MediQueue Works
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-navy sm:text-[28px]">
                  From Appointment Request to Completed Consultation
                </h2>
              </div>

              <div
                aria-label="Queue status lifecycle"
                className="flex flex-wrap items-center gap-1.5 rounded-control border border-border bg-background px-3 py-2 text-[11px] font-semibold"
              >
                <span className="rounded-sm-token bg-info/10 px-2 py-0.5 text-info">
                  Booked
                </span>
                <span className="text-text-muted" aria-hidden="true">→</span>
                <span className="rounded-sm-token bg-warning/10 px-2 py-0.5 text-warning">
                  Waiting
                </span>
                <span className="text-text-muted" aria-hidden="true">→</span>
                <span className="rounded-sm-token bg-accent/10 px-2 py-0.5 text-accent">
                  Called
                </span>
                <span className="text-text-muted" aria-hidden="true">→</span>
                <span className="rounded-sm-token bg-success/10 px-2 py-0.5 text-success">
                  Completed
                </span>
              </div>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((item) => {
                const StepIcon = item.icon
                return (
                  <div
                    key={item.step}
                    className="flex flex-col justify-between rounded-card border border-border bg-background p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-control ${item.badgeClass}`}
                        >
                          <StepIcon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <span className="font-mono text-xs font-bold text-primary">
                          STEP {item.step}
                        </span>
                      </div>
                      <h3 className="mt-4 font-display text-base font-bold text-navy">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-text-muted">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-4 border-t border-border pt-3">
                      {item.isStatusFlow ? (
                        <div className="flex flex-wrap items-center gap-1 text-[11px] font-semibold">
                          <span className="rounded-sm-token bg-info/10 px-1.5 py-0.5 text-info">
                            Booked
                          </span>
                          <span className="text-text-muted" aria-hidden="true">→</span>
                          <span className="rounded-sm-token bg-warning/10 px-1.5 py-0.5 text-warning">
                            Waiting
                          </span>
                          <span className="text-text-muted" aria-hidden="true">→</span>
                          <span className="rounded-sm-token bg-accent/10 px-1.5 py-0.5 text-accent">
                            Called
                          </span>
                          <span className="text-text-muted" aria-hidden="true">→</span>
                          <span className="rounded-sm-token bg-success/10 px-1.5 py-0.5 text-success">
                            Completed
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {item.pills.map((pill) => (
                            <span
                              key={pill}
                              className="rounded-sm-token border border-border bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-text-muted"
                            >
                              {pill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Why Choose MediQueue Section */}
        <section id="why-mediqueue" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-12 sm:px-6 lg:py-16">
          <div className="flex flex-col justify-between gap-8 rounded-section border border-border/80 bg-surface/95 p-6 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.06)] sm:p-8 lg:flex-row lg:items-center">
            <div className="max-w-md space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Why Choose MediQueue
              </p>
              <h2 className="font-display text-2xl font-bold text-navy sm:text-[28px]">
                Designed for Speed, Clarity &amp; Zero Clutter
              </h2>
              <p className="text-sm leading-relaxed text-text-muted">
                Every workflow is structured cleanly around role boundaries and browser-local
                storage first, while staying ready for future cloud database integration.
              </p>
              <div className="pt-2">
                <Button
                  variant="primary"
                  onClick={handleDemoAction}
                  className="bg-gradient-to-r from-primary to-blue-700 shadow-sm shadow-primary/20"
                >
                  Explore Demo Roles
                </Button>
              </div>
            </div>

            <div className="grid flex-1 gap-4 sm:grid-cols-2">
              {WHY_MEDIQUEUE.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.title}
                    className="rounded-card border border-border bg-background p-4"
                  >
                    <Icon className="h-5 w-5 text-secondary" aria-hidden="true" />
                    <h3 className="mt-2.5 font-display text-sm font-bold text-navy">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-text-muted">
                      {item.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer onDemoLoginClick={handleDemoAction} />

      <Modal
        isOpen={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        title="Demo Role Login"
        footer={
          <>
            <Button variant="outline" onClick={() => setDemoModalOpen(false)}>
              Close
            </Button>
            <a
              href="#doctors-preview"
              onClick={() => setDemoModalOpen(false)}
              className="inline-flex items-center justify-center rounded-control bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90"
            >
              View Doctor Preview
            </a>
          </>
        }
      >
        <p className="leading-relaxed text-text-muted">
          Use the Demo Role Selector (<code className="font-mono text-xs text-navy">/login</code>)
          to explore Patient, Doctor, Receptionist, and Clinic Admin workflows with
          fictional browser-local data.
        </p>
      </Modal>
    </div>
  )
}

export default LandingPage
