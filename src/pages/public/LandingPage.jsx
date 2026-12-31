import { useMemo } from 'react'
import {
  Activity,
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  HeartPulse,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Ticket,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../../context/useApp'
import useCurrentDate from '../../hooks/useCurrentDate'
import { getSlotBreakdownForDoctor } from '../../utils/appointmentRules'
import { formatTimeSlotLabel } from '../../utils/dateHelpers'
import { Button, EmptyState, StatusBadge } from '../../components/common'
import Footer from '../../components/layout/Footer'
import PublicNavbar from '../../components/layout/PublicNavbar'

const SERVICES = [
  {
    icon: CalendarCheck,
    title: 'Smart Appointment Booking',
    description:
      'Patients browse doctors by specialty, pick open time slots, and prevent duplicate bookings automatically.',
    accent: 'bg-primary/10 text-primary',
    previewLabel: 'Slot Guard · Conflict Prevention',
  },
  {
    icon: Ticket,
    title: 'Daily Queue Token Tracking',
    description:
      'Receptionists generate doctor-wise daily tokens at check-in so waiting rooms stay calm and transparent.',
    accent: 'bg-secondary/10 text-secondary',
    previewLabel: 'Ordered Daily Queue Tokens',
  },
  {
    icon: Stethoscope,
    title: 'Doctor Schedule Control',
    description:
      'Clinicians manage date availability, review waiting patients, and complete consultations in one click.',
    accent: 'bg-accent/10 text-accent',
    previewLabel: 'Desk · Call Next & Complete',
  },
  {
    icon: ClipboardList,
    title: 'Centralized Clinic Operations',
    description:
      'Administrators monitor appointment analytics, staff accounts, departments, and clinic settings.',
    accent: 'bg-info/10 text-info',
    previewLabel: 'Admin · Live Dept & Load KPIs',
  },
]

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: UserPlus,
    badgeClass: 'bg-primary/10 text-primary',
    title: 'Sign In or Register',
    description:
      'Patients create a personal account online; doctors, receptionists, and admins sign in with clinic credentials.',
    pills: ['Patient Signup', 'Role-Based Auth'],
  },
  {
    step: '02',
    icon: CalendarCheck,
    badgeClass: 'bg-secondary/10 text-secondary',
    title: 'Pick a Doctor & Slot',
    description:
      'Patients filter specialists by department, view open clinic hours, and confirm an available slot.',
    pills: ['Live Slot Check', 'Instant Booking'],
  },
  {
    step: '03',
    icon: Ticket,
    badgeClass: 'bg-warning/10 text-warning',
    title: 'Check In & Issue Token',
    description:
      'Reception checks in scheduled arrivals and walk-in visitors into a unified sequential daily queue.',
    pills: ['Check-In Desk', 'Walk-In Support'],
  },
  {
    step: '04',
    icon: Activity,
    badgeClass: 'bg-success/10 text-success',
    title: 'Track Real-Time Status',
    description:
      'Every consultation stays synced from Booked and Waiting through Called, In Consultation, and Completed.',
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
    title: 'Role-Enforced Security',
    description: 'Patients view only their own visits while staff workspaces enforce clinic permissions.',
  },
  {
    icon: Users,
    title: 'Four Role-Focused Views',
    description: 'Patients, doctors, receptionists, and admins see only the tools needed for their tasks.',
  },
  {
    icon: Sparkles,
    title: 'Clean, Accessible UI',
    description: 'Responsive mobile-to-desktop layouts with clear status badges and readable contrast.',
  },
]

function getInitials(name = '') {
  const cleaned = name.replace(/^Dr\.\s*/i, '').trim()
  if (!cleaned) return 'DR'
  return cleaned
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

/**
 * Responsive public landing page driven dynamically by live ClinicSettings,
 * Doctor roster, and Department counts from MongoDB.
 */
function LandingPage({ onNavigateLogin }) {
  const navigate = useNavigate()
  const {
    currentUser,
    doctors,
    departments,
    schedules,
    occupiedSlots,
    clinicSettings,
  } = useApp()
  const todayIso = useCurrentDate()

  const clinicName = clinicSettings?.clinicName?.trim() || 'MediQueue'
  const openingHours = clinicSettings?.openingHours?.trim() || ''

  const departmentsById = useMemo(
    () => new Map(departments.map((d) => [d.id, d])),
    [departments]
  )

  const featuredDoctors = useMemo(
    () =>
      [...doctors]
        .sort((a, b) => Number(b.available) - Number(a.available) || a.name.localeCompare(b.name))
        .slice(0, 4),
    [doctors]
  )

  const activeDoctorsCount = useMemo(
    () => doctors.filter((d) => d.available).length,
    [doctors]
  )
  const activeDepartmentsCount = useMemo(
    () => departments.filter((d) => d.isActive).length,
    [departments]
  )

  const handleBookCta = () => {
    if (currentUser) {
      const role = String(currentUser.role).toUpperCase()
      if (role === 'PATIENT') {
        navigate('/patient/doctors')
        return
      }
      navigate(`/${role.toLowerCase()}`)
      return
    }
    if (onNavigateLogin) {
      onNavigateLogin()
      return
    }
    navigate('/login')
  }

  return (
    <div
      id="top"
      className="min-h-screen bg-background bg-[radial-gradient(ellipse_at_top_left,rgba(37,99,235,0.08),transparent_45%),radial-gradient(ellipse_at_top_right,rgba(20,184,166,0.09),transparent_45%)] text-text-primary"
    >
      <PublicNavbar onLoginClick={onNavigateLogin ?? (() => navigate('/login'))} />

      <main>
        {/* Hero Section */}
        <section className="relative overflow-x-clip pb-10 pt-8 sm:pt-10 lg:pb-16 lg:pt-14">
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
                <span>{clinicSettings?.tagline?.trim() || 'Smart Clinic Appointment & Queue Management'}</span>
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
                  onClick={handleBookCta}
                  className="bg-gradient-to-r from-primary to-blue-700 shadow-md shadow-primary/20 hover:from-primary/95 hover:to-blue-800"
                >
                  <span>Book Appointment</span>
                  <ArrowRight className="ml-1 inline h-4 w-4" aria-hidden="true" />
                </Button>
                <a
                  href="#doctors-preview"
                  className="inline-flex items-center justify-center rounded-control border border-border bg-surface/90 px-5 py-2.5 text-base font-medium text-text-primary shadow-xs backdrop-blur-xs transition-colors hover:bg-surface"
                >
                  Find Doctors
                </a>
              </div>
            </div>

            <div className="relative lg:col-span-6 lg:px-4">
              <div className="rounded-section border border-white/90 bg-white/75 p-5 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.09)] ring-1 ring-border/75 backdrop-blur-md sm:p-6">
                <div className="flex items-center justify-between border-b border-border/80 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                      Outpatient Overview
                    </p>
                    <h2 className="font-display text-base font-bold text-navy">
                      {clinicName} Care Desk
                    </h2>
                  </div>
                  <StatusBadge status="ACTIVE" size="sm" />
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-card border border-border/80 bg-surface/95 p-4 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-text-muted">Active Specialists</span>
                      <Stethoscope className="h-4 w-4 text-primary" aria-hidden="true" />
                    </div>
                    <p className="mt-2 font-display text-2xl font-bold text-navy">
                      {activeDoctorsCount}
                    </p>
                    <p className="mt-0.5 text-[11px] text-text-muted">
                      Available for consultation booking
                    </p>
                  </div>

                  <div className="rounded-card border border-border/80 bg-surface/95 p-4 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-text-muted">Clinic Departments</span>
                      <Building2 className="h-4 w-4 text-secondary" aria-hidden="true" />
                    </div>
                    <p className="mt-2 font-display text-2xl font-bold text-navy">
                      {activeDepartmentsCount}
                    </p>
                    <p className="mt-0.5 text-[11px] text-text-muted">
                      Active clinical specialties
                    </p>
                  </div>
                </div>

                <div className="mt-3 rounded-card border border-border/80 bg-surface/95 p-4 shadow-xs space-y-2.5">
                  <p className="text-xs font-semibold text-navy">
                    Structured Consultation Lifecycle
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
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
                  {openingHours && (
                    <p className="flex items-center gap-1.5 pt-1 text-xs text-text-muted">
                      <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      <span>Hours: {openingHours}</span>
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-control bg-navy px-4 py-3 text-xs text-slate-200 shadow-inner">
                  <span>Role-Based Workspaces</span>
                  <span className="font-mono text-secondary">Patient · Doctor · Reception · Admin</span>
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
                Outpatient clinics can eliminate double-bookings, uncertain availability, and
                crowded lobbies by connecting patients, receptionists, clinicians, and
                administrators around a single source of appointment and queue status.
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

        {/* Doctor Directory Section */}
        <section
          id="doctors-preview"
          className="scroll-mt-24 border-y border-border/80 bg-surface/90 py-12 backdrop-blur-xs lg:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Medical Specialists
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-navy sm:text-[28px]">
                  {clinicName} Doctors
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm text-text-muted">
                  Browse specialists available for outpatient consultation. Sign in or create a
                  patient account to reserve a date and time slot.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={handleBookCta}>
                {currentUser ? 'View Full Directory' : 'Sign In to Book'}
              </Button>
            </div>

            {featuredDoctors.length === 0 ? (
              <div className="mt-8">
                <EmptyState
                  icon={Stethoscope}
                  title="Doctor roster is being configured"
                  description="No specialists have been added yet. Clinic administrators can add departments and doctors from the Admin dashboard."
                  actionLabel="Sign In"
                  onAction={handleBookCta}
                />
              </div>
            ) : (
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {featuredDoctors.map((doctor) => {
                  const isAvailable = Boolean(doctor.available)
                  const dept = departmentsById.get(doctor.departmentId)
                  const breakdown = getSlotBreakdownForDoctor({
                    doctor,
                    date: todayIso,
                    schedules,
                    appointments: occupiedSlots,
                  })
                  const nextSlots = breakdown.availableSlots.slice(0, 3)

                  return (
                    <article
                      key={doctor.id}
                      className="flex flex-col justify-between rounded-card border border-border bg-background p-5 transition-shadow hover:shadow-card"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex h-11 w-11 items-center justify-center rounded-control bg-primary/10 font-display text-sm font-bold text-primary">
                            {getInitials(doctor.name)}
                          </div>
                          <StatusBadge
                            status={isAvailable ? 'ACTIVE' : 'UNAVAILABLE'}
                            size="sm"
                          />
                        </div>
                        <h3 className="mt-4 font-display text-base font-bold text-navy">
                          {doctor.name}
                        </h3>
                        <p className="text-xs font-medium text-secondary">
                          {dept?.name ?? doctor.specialty}
                        </p>
                        <p className="mt-2 text-xs text-text-muted">
                          {doctor.experience} yrs experience
                        </p>

                        <div className="mt-4">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                            Today&apos;s Open Slots
                          </span>
                          {!isAvailable ? (
                            <p className="mt-1.5 text-xs font-medium text-amber-700">
                              Currently Unavailable
                            </p>
                          ) : nextSlots.length > 0 ? (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {nextSlots.map((slot) => (
                                <span
                                  key={slot}
                                  className="rounded-sm-token border border-border bg-surface px-2 py-1 font-mono text-[11px] font-medium text-text-primary"
                                >
                                  {formatTimeSlotLabel(slot)}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-1.5 text-xs text-text-muted">
                              No open slots left today
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                        <span className="font-mono text-sm font-semibold text-navy">
                          ${doctor.consultationFee}
                        </span>
                        <Button
                          variant={isAvailable ? 'primary' : 'ghost'}
                          size="sm"
                          disabled={!isAvailable}
                          onClick={handleBookCta}
                        >
                          {isAvailable ? 'Book Slot' : 'Unavailable'}
                        </Button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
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
                Why Choose {clinicName}
              </p>
              <h2 className="font-display text-2xl font-bold text-navy sm:text-[28px]">
                Designed for Speed, Clarity &amp; Zero Clutter
              </h2>
              <p className="text-sm leading-relaxed text-text-muted">
                Every workflow is backed by structured MongoDB persistence and strict role
                permissions so patients and clinic teams stay synchronized at all times.
              </p>
              <div className="pt-2">
                <Button
                  variant="primary"
                  onClick={handleBookCta}
                  className="bg-gradient-to-r from-primary to-blue-700 shadow-sm shadow-primary/20"
                >
                  {currentUser ? 'Go to Workspace' : 'Get Started'}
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

      <Footer />
    </div>
  )
}

export default LandingPage
