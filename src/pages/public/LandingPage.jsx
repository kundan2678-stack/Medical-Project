import { useState } from 'react'
import {
  ArrowRight,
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
  },
  {
    id: 'doc-preview-2',
    name: 'Dr. Elena Vance',
    specialty: 'Pediatrics',
    experience: '9 yrs experience',
    fee: '$65',
    status: 'ACTIVE',
    initials: 'EV',
  },
  {
    id: 'doc-preview-3',
    name: 'Dr. Omar Farooq',
    specialty: 'Orthopedics',
    experience: '14 yrs experience',
    fee: '$90',
    status: 'ACTIVE',
    initials: 'OF',
  },
  {
    id: 'doc-preview-4',
    name: 'Dr. Maya Kapoor',
    specialty: 'Dermatology',
    experience: '7 yrs experience',
    fee: '$70',
    status: 'INACTIVE',
    initials: 'MK',
  },
]

const SERVICES = [
  {
    icon: CalendarCheck,
    title: 'Smart Appointment Booking',
    description:
      'Patients browse doctors by specialty, pick open time slots, and prevent duplicate bookings automatically.',
    accent: 'bg-primary/10 text-primary',
  },
  {
    icon: Ticket,
    title: 'Daily Queue Token Tracking',
    description:
      'Receptionists generate doctor-wise daily tokens at check-in so waiting rooms stay calm and transparent.',
    accent: 'bg-secondary/10 text-secondary',
  },
  {
    icon: Stethoscope,
    title: 'Doctor Schedule Control',
    description:
      'Clinicians view today’s ordered queue, call the next waiting patient, and complete visits in one click.',
    accent: 'bg-accent/10 text-accent',
  },
  {
    icon: ClipboardList,
    title: 'Centralized Clinic Overview',
    description:
      'Administrators monitor daily appointment activity, active doctors, and department demand without paper logs.',
    accent: 'bg-info/10 text-info',
  },
]

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Select Your Demo Role',
    description:
      'Enter as a Patient, Doctor, Receptionist, or Clinic Admin using fictional demonstration accounts.',
  },
  {
    step: '02',
    title: 'Pick a Doctor & Slot',
    description:
      'Patients choose a department, review doctor availability, and reserve an open clinic slot.',
  },
  {
    step: '03',
    title: 'Check In & Get a Token',
    description:
      'Reception checks in arrived and walk-in patients, assigning a sequential daily queue token.',
  },
  {
    step: '04',
    title: 'Track Real-Time Status',
    description:
      'Statuses stay synced from Booked and Waiting through Called, In Consultation, and Completed.',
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

  const handleDemoAction = () => {
    if (onNavigateLogin) {
      onNavigateLogin()
      return
    }
    setDemoModalOpen(true)
  }

  return (
    <div id="top" className="min-h-screen bg-background text-text-primary">
      <PublicNavbar onDemoLoginClick={handleDemoAction} />

      <main>
        {/* Hero Section */}
        <section className="border-b border-border bg-surface">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-sm-token border border-secondary/25 bg-secondary/10 px-3 py-1 text-xs font-semibold text-secondary">
                <HeartPulse className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Smart Clinic Appointment &amp; Queue Management</span>
              </div>

              <h1 className="font-display text-3xl font-extrabold tracking-tight text-navy sm:text-4xl lg:text-[40px] lg:leading-[1.15]">
                Your Health, Our Priority
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-text-muted">
                Book appointments, find trusted doctors and manage your clinic visits
                with ease.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" size="lg" onClick={handleDemoAction}>
                  <span>Book Appointment</span>
                  <ArrowRight className="ml-1 inline h-4 w-4" aria-hidden="true" />
                </Button>
                <Button variant="outline" size="lg" onClick={handleDemoAction}>
                  Find Doctors
                </Button>
              </div>

              <p className="rounded-control border border-border bg-background px-3.5 py-2.5 text-xs text-text-muted">
                <strong className="font-semibold text-navy">Phase 1 Demo Note:</strong>{' '}
                Both actions open the Demo Role Selector (<code className="font-mono">/login</code>{' '}
                routing connects in Day 4). All clinic records use fictional browser-local data.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-section border border-border bg-background p-5 shadow-card sm:p-6">
                <div className="flex items-center justify-between border-b border-border pb-4">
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
                  <div className="flex items-center justify-between rounded-card border border-border bg-surface p-3.5">
                    <div>
                      <p className="font-mono text-xs font-semibold text-primary">
                        TOK-014 · 09:30 AM
                      </p>
                      <p className="text-sm font-semibold text-navy">
                        Dr. Aarav Mehta · Cardiology
                      </p>
                    </div>
                    <StatusBadge status="IN_CONSULTATION" size="sm" />
                  </div>

                  <div className="flex items-center justify-between rounded-card border border-border bg-surface p-3.5">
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

                  <div className="flex items-center justify-between rounded-card border border-border bg-surface p-3.5">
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

                <div className="mt-4 flex items-center justify-between rounded-control bg-navy px-4 py-3 text-xs text-slate-200">
                  <span>4 Demo Roles Ready</span>
                  <span className="font-mono text-secondary">Patient · Doctor · Staff · Admin</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Healthcare Introduction Section */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid gap-8 rounded-section border border-border bg-surface p-6 shadow-card sm:p-8 lg:grid-cols-2 lg:items-center">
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
              <div className="rounded-card border border-border bg-background p-4">
                <CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" />
                <h3 className="mt-2 font-display text-sm font-bold text-navy">
                  Live Status Clarity
                </h3>
                <p className="mt-1 text-xs text-text-muted">
                  Everyone sees Booked, Waiting, Called, In Consultation, and Completed states.
                </p>
              </div>
              <div className="rounded-card border border-border bg-background p-4">
                <UserCheck className="h-5 w-5 text-primary" aria-hidden="true" />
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
        <section id="doctors-preview" className="border-y border-border bg-surface py-12 lg:py-16">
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
                  booking launch in Phase 2 after selecting the Patient demo role.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={handleDemoAction}>
                Open Demo Login
              </Button>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {TEASER_DOCTORS.map((doctor) => (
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
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                    <span className="font-mono text-sm font-semibold text-navy">
                      {doctor.fee}
                    </span>
                    <Button variant="ghost" size="sm" onClick={handleDemoAction}>
                      Book Demo
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Healthcare Services Section */}
        <section id="services" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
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
                  className="rounded-card border border-border bg-surface p-5 shadow-card"
                >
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
              )
            })}
          </div>
        </section>

        {/* How MediQueue Works Section */}
        <section id="how-it-works" className="border-y border-border bg-surface py-12 lg:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                How MediQueue Works
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-navy sm:text-[28px]">
                From Appointment Request to Completed Consultation
              </h2>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-card border border-border bg-background p-5"
                >
                  <span className="font-mono text-xs font-bold text-primary">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 font-display text-base font-bold text-navy">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-text-muted">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why Choose MediQueue Section */}
        <section id="why-mediqueue" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="flex flex-col justify-between gap-8 rounded-section border border-border bg-surface p-6 shadow-card sm:p-8 lg:flex-row lg:items-center">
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
                <Button variant="primary" onClick={handleDemoAction}>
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
        title="Demo Login Arrives in Day 4"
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
          You are previewing <strong className="text-navy">Task 3 (Day 3)</strong>—the
          responsive public Landing Page. On <strong className="text-navy">Day 4</strong>,
          we will wire <code className="font-mono text-xs text-navy">react-router-dom</code>{' '}
          so <strong>Book Appointment</strong>, <strong>Find Doctors</strong>, and{' '}
          <strong>Demo Login</strong> navigate directly to{' '}
          <code className="font-mono text-xs text-navy">/login</code> for fictional role
          selection (Patient, Doctor, Receptionist, Admin).
        </p>
      </Modal>
    </div>
  )
}

export default LandingPage
