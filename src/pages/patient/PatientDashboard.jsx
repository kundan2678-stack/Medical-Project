import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Stethoscope,
  Ticket,
  XCircle,
} from 'lucide-react'
import { useApp } from '../../context/useApp'
import useCurrentDate from '../../hooks/useCurrentDate'
import { Button, DashboardCard, EmptyState, StatusBadge } from '../../components/common'
import AppointmentDetailsModal from '../../components/appointments/AppointmentDetailsModal'
import CancelAppointmentModal from '../../components/appointments/CancelAppointmentModal'
import RescheduleModal from '../../components/appointments/RescheduleModal'
import AppShell from '../../components/layout/AppShell'
import { canModifyAppointment, isUpcomingAppointment } from '../../utils/appointmentRules'
import { formatDisplayDate, formatTimeSlotLabel } from '../../utils/dateHelpers'

/**
 * Enhanced Patient Dashboard with live counts, quick actions, and interactive appointment modals.
 */
function PatientDashboard() {
  const {
    currentUser,
    patients,
    doctors,
    departments,
    schedules,
    appointments,
    occupiedSlots,
    queueTokens,
  } = useApp()
  const todayIso = useCurrentDate()

  const [detailsAppt, setDetailsAppt] = useState(null)
  const [rescheduleAppt, setRescheduleAppt] = useState(null)
  const [cancelAppt, setCancelAppt] = useState(null)

  const doctorsById = useMemo(
    () => new Map(doctors.map((doc) => [doc.id, doc])),
    [doctors]
  )
  const departmentsById = useMemo(
    () => new Map(departments.map((dept) => [dept.id, dept])),
    [departments]
  )
  const tokensById = useMemo(
    () => new Map(queueTokens.map((tok) => [tok.id, tok])),
    [queueTokens]
  )

  const patientRecord = patients.find((p) => p.userId === currentUser?.id)
  const myAppointments = patientRecord
    ? appointments.filter((appt) => appt.patientId === patientRecord.id)
    : []

  const upcoming = [...myAppointments]
    .filter((appt) => isUpcomingAppointment(appt, todayIso))
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))

  const completedCount = myAppointments.filter((appt) => appt.status === 'COMPLETED').length
  const cancelledCount = myAppointments.filter((appt) => appt.status === 'CANCELLED').length
  const nextAppointment = upcoming[0] ?? null
  const nextDoctor = nextAppointment ? doctorsById.get(nextAppointment.doctorId) : null
  const nextToken = nextAppointment?.tokenId
    ? tokensById.get(nextAppointment.tokenId)
    : null

  return (
    <AppShell title="Patient Dashboard">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-5 shadow-card">
        <div>
          <h2 className="font-display text-lg font-bold text-navy">
            Welcome, {currentUser?.name ?? 'Patient'}
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            Find clinic specialists, book open slots, and manage your upcoming visits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/patient/doctors"
            className="inline-flex items-center gap-2 rounded-control bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90"
          >
            <Stethoscope className="h-4 w-4" aria-hidden="true" />
            <span>Find Doctors</span>
          </Link>
          <Link
            to="/patient/appointments"
            className="inline-flex items-center gap-2 rounded-control border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-background"
          >
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            <span>My Appointments</span>
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Total Appointments"
          value={myAppointments.length}
          icon={CalendarCheck}
          description="All recorded visits"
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

      <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-navy">
            Next &amp; Upcoming Appointments
          </h3>
          <Link
            to="/patient/appointments"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <span>Manage All</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {nextAppointment ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-primary/25 bg-primary/5 p-4">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                  Next Visit
                </p>
                <p className="text-sm font-bold text-navy">
                  {nextDoctor ? nextDoctor.name : 'Assigned Doctor'}
                </p>
                <p className="text-xs text-text-muted">
                  {nextDoctor?.specialty ?? 'Clinic Visit'} ·{' '}
                  {formatDisplayDate(nextAppointment.date)} at{' '}
                  {formatTimeSlotLabel(nextAppointment.time)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {nextToken && (
                  <span className="inline-flex items-center gap-1.5 rounded-sm-token bg-primary/10 px-2.5 py-1 font-mono text-xs font-semibold text-primary">
                    <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                    {nextToken.tokenNumber}
                  </span>
                )}
                <StatusBadge status={nextAppointment.status} />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDetailsAppt(nextAppointment)}
                >
                  Details
                </Button>
                {canModifyAppointment(nextAppointment) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setRescheduleAppt(nextAppointment)}
                  >
                    Reschedule
                  </Button>
                )}
              </div>
            </div>

            {upcoming.length > 1 && (
              <ul className="divide-y divide-border rounded-control border border-border">
                {upcoming.slice(1, 4).map((appt) => {
                  const doc = doctorsById.get(appt.doctorId)
                  const tok = appt.tokenId ? tokensById.get(appt.tokenId) : null
                  return (
                    <li
                      key={appt.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-navy">
                          {doc ? doc.name : appt.doctorId}
                        </p>
                        <p className="text-xs text-text-muted">
                          {formatDisplayDate(appt.date)} · {formatTimeSlotLabel(appt.time)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {tok && (
                          <span className="font-mono text-xs font-semibold text-primary">
                            {tok.tokenNumber}
                          </span>
                        )}
                        <StatusBadge status={appt.status} size="sm" />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDetailsAppt(appt)}
                        >
                          Details
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        ) : (
          <EmptyState
            icon={CalendarCheck}
            title="No upcoming appointments"
            description="Browse the Doctor Directory to reserve an open consultation slot."
          />
        )}
      </section>

      <AppointmentDetailsModal
        isOpen={Boolean(detailsAppt)}
        onClose={() => setDetailsAppt(null)}
        appointment={detailsAppt}
        doctor={detailsAppt ? doctorsById.get(detailsAppt.doctorId) ?? null : null}
        department={
          detailsAppt ? departmentsById.get(detailsAppt.departmentId) ?? null : null
        }
        token={detailsAppt?.tokenId ? tokensById.get(detailsAppt.tokenId) ?? null : null}
        onReschedule={setRescheduleAppt}
        onCancel={setCancelAppt}
      />

      <RescheduleModal
        isOpen={Boolean(rescheduleAppt)}
        onClose={() => setRescheduleAppt(null)}
        appointment={rescheduleAppt}
        doctor={rescheduleAppt ? doctorsById.get(rescheduleAppt.doctorId) ?? null : null}
        schedules={schedules}
        appointments={occupiedSlots}
      />

      <CancelAppointmentModal
        isOpen={Boolean(cancelAppt)}
        onClose={() => setCancelAppt(null)}
        appointment={cancelAppt}
        doctor={cancelAppt ? doctorsById.get(cancelAppt.doctorId) ?? null : null}
      />
    </AppShell>
  )
}

export default PatientDashboard
