import { CalendarCheck, CheckCircle2, Clock, Ticket, XCircle } from 'lucide-react'
import { useApp } from '../../context/useApp'
import { DashboardCard, EmptyState, StatusBadge } from '../../components/common'
import AppShell from '../../components/layout/AppShell'

const UPCOMING_STATUSES = new Set(['BOOKED', 'WAITING', 'CALLED', 'IN_CONSULTATION'])

/**
 * Starter Patient Dashboard showing live appointment metrics and next visit summary.
 */
function PatientDashboard() {
  const { currentUser, patients, doctors, appointments, queueTokens } = useApp()

  const patientRecord = patients.find((p) => p.userId === currentUser?.id)
  const myAppointments = patientRecord
    ? appointments.filter((appt) => appt.patientId === patientRecord.id)
    : []

  const upcoming = myAppointments.filter((appt) => UPCOMING_STATUSES.has(appt.status))
  const completedCount = myAppointments.filter((appt) => appt.status === 'COMPLETED').length
  const cancelledCount = myAppointments.filter((appt) => appt.status === 'CANCELLED').length
  const nextAppointment = upcoming[0] ?? null
  const nextDoctor = nextAppointment
    ? doctors.find((d) => d.id === nextAppointment.doctorId)
    : null
  const nextToken = nextAppointment?.tokenId
    ? queueTokens.find((t) => t.id === nextAppointment.tokenId)
    : null

  return (
    <AppShell title="Patient Dashboard">
      <section className="rounded-card border border-border bg-surface p-5 shadow-card">
        <h2 className="font-display text-lg font-bold text-navy">
          Welcome, {currentUser?.name ?? 'Patient'}
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          Track your upcoming clinic visits, queue tokens, and appointment statuses.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Total Appointments"
          value={myAppointments.length}
          icon={CalendarCheck}
          description="All fictional visits"
          color="primary"
        />
        <DashboardCard
          title="Upcoming"
          value={upcoming.length}
          icon={Clock}
          description="Booked or in queue"
          color="info"
        />
        <DashboardCard
          title="Completed"
          value={completedCount}
          icon={CheckCircle2}
          description="Finished consultations"
          color="success"
        />
        <DashboardCard
          title="Cancelled"
          value={cancelledCount}
          icon={XCircle}
          description="Cancelled bookings"
          color="error"
        />
      </section>

      <section className="rounded-card border border-border bg-surface p-6 shadow-card">
        <h3 className="font-display text-base font-bold text-navy">
          Next Appointment Preview
        </h3>

        {nextAppointment ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-background p-4">
            <div className="space-y-1">
              <p className="text-sm font-bold text-navy">
                {nextDoctor ? nextDoctor.name : 'Assigned Doctor'}
              </p>
              <p className="text-xs text-text-muted">
                {nextDoctor?.specialty ?? 'Clinic Visit'} · {nextAppointment.date} at{' '}
                {nextAppointment.time}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {nextToken && (
                <span className="inline-flex items-center gap-1.5 rounded-sm-token bg-primary/10 px-2.5 py-1 font-mono text-xs font-semibold text-primary">
                  <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                  {nextToken.tokenNumber}
                </span>
              )}
              <StatusBadge status={nextAppointment.status} />
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <EmptyState
              icon={CalendarCheck}
              title="No upcoming appointments yet"
              description="Seeded LocalStorage demo appointments arrive in Day 5, and full doctor booking launches in Phase 2."
            />
          </div>
        )}
      </section>
    </AppShell>
  )
}

export default PatientDashboard
