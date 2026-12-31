import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarCheck,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Ticket,
  UserPlus,
} from 'lucide-react'
import { useApp } from '../../context/useApp'
import useCurrentDate from '../../hooks/useCurrentDate'
import { sortWaitingTokens } from '../../utils/queueRules'
import { DashboardCard, EmptyState, StatusBadge } from '../../components/common'
import DoctorAppointmentDetailsModal from '../../components/doctors/DoctorAppointmentDetailsModal'
import AppShell from '../../components/layout/AppShell'

const CHECKED_IN_STATUSES = new Set(['WAITING', 'CALLED', 'IN_CONSULTATION'])

/**
 * Upgraded Receptionist Dashboard using `useCurrentDate()`, currently serving token,
 * next waiting patient, and quick actions to Queue & Walk-In pages.
 */
function ReceptionistDashboard() {
  const { currentUser, appointments, queueTokens, patients, doctors } = useApp()
  const todayIso = useCurrentDate()
  const [selectedAppt, setSelectedAppt] = useState(null)

  const patientsById = useMemo(
    () => new Map(patients.map((p) => [p.id, p])),
    [patients]
  )
  const doctorsById = useMemo(
    () => new Map(doctors.map((d) => [d.id, d])),
    [doctors]
  )
  const appointmentsById = useMemo(
    () => new Map(appointments.map((a) => [a.id, a])),
    [appointments]
  )
  const tokensById = useMemo(
    () => new Map(queueTokens.map((t) => [t.id, t])),
    [queueTokens]
  )

  const todayAppointments = useMemo(
    () => appointments.filter((appt) => appt.date === todayIso),
    [appointments, todayIso]
  )
  const checkedInCount = todayAppointments.filter((appt) =>
    CHECKED_IN_STATUSES.has(appt.status)
  ).length
  const waitingCount = todayAppointments.filter((appt) => appt.status === 'WAITING').length

  const todayTokens = useMemo(
    () =>
      sortWaitingTokens(
        queueTokens.filter(
          (token) => token.queueDate === todayIso && token.status !== 'CANCELLED'
        )
      ),
    [queueTokens, todayIso]
  )

  const servingToken =
    todayTokens.find((t) => t.status === 'IN_CONSULTATION') ??
    todayTokens.find((t) => t.status === 'CALLED') ??
    null
  const nextWaitingToken = todayTokens.find((t) => t.status === 'WAITING') ?? null

  return (
    <AppShell title="Receptionist Dashboard">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-5 shadow-card">
        <div>
          <h2 className="font-display text-lg font-bold text-navy">
            Front Desk Overview · {currentUser?.name ?? 'Receptionist'}
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            Check in arrived appointments, register walk-ins, and monitor active tokens.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/receptionist/walk-in"
            className="inline-flex items-center gap-2 rounded-control border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-background"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Register Walk-In</span>
          </Link>
          <Link
            to="/receptionist/queue"
            className="inline-flex items-center gap-2 rounded-control bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90"
          >
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            <span>Manage Clinic Queue</span>
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Today's Appointments"
          value={todayAppointments.length}
          icon={CalendarCheck}
          description={todayIso}
          color="primary"
        />
        <DashboardCard
          title="Checked-In Patients"
          value={checkedInCount}
          icon={ClipboardCheck}
          description="Waiting, called, or in room"
          color="secondary"
        />
        <DashboardCard
          title="Waiting Queue"
          value={waitingCount}
          icon={Clock}
          description={
            nextWaitingToken ? `Next: ${nextWaitingToken.tokenNumber}` : 'Queue clear'
          }
          color="warning"
        />
        <DashboardCard
          title="Currently Serving"
          value={servingToken ? servingToken.tokenNumber : 'None'}
          icon={Ticket}
          description={
            servingToken
              ? `${doctorsById.get(servingToken.doctorId)?.name ?? ''} · ${servingToken.status.replace('_', ' ')}`
              : 'No active call'
          }
          color="info"
        />
      </section>

      <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-navy">
            Active Queue Tokens Today
          </h3>
          <Link
            to="/receptionist/queue"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Open Full Queue Desk
          </Link>
        </div>

        {todayTokens.length > 0 ? (
          <ul className="divide-y divide-border rounded-control border border-border">
            {todayTokens.map((token) => {
              const patient = patientsById.get(token.patientId)
              const doctor = doctorsById.get(token.doctorId)
              const appt = appointmentsById.get(token.appointmentId)
              return (
                <li
                  key={token.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                >
                  <button
                    type="button"
                    onClick={() => appt && setSelectedAppt(appt)}
                    className="text-left hover:underline cursor-pointer"
                  >
                    <span className="font-mono text-xs font-bold text-primary">
                      {token.tokenNumber}
                    </span>{' '}
                    <span className="font-semibold text-navy">
                      {patient ? patient.name : token.patientId}
                    </span>
                    <p className="text-xs text-text-muted">
                      {doctor ? doctor.name : token.doctorId}
                    </p>
                  </button>
                  <StatusBadge status={token.status} size="sm" />
                </li>
              )
            })}
          </ul>
        ) : (
          <EmptyState
            icon={Ticket}
            title="No queue tokens issued today"
            description="Check in a booked patient or register a walk-in from the Clinic Queue."
          />
        )}
      </section>

      <DoctorAppointmentDetailsModal
        isOpen={Boolean(selectedAppt)}
        onClose={() => setSelectedAppt(null)}
        appointment={selectedAppt}
        patient={selectedAppt ? patientsById.get(selectedAppt.patientId) ?? null : null}
        doctor={selectedAppt ? doctorsById.get(selectedAppt.doctorId) ?? null : null}
        token={selectedAppt?.tokenId ? tokensById.get(selectedAppt.tokenId) ?? null : null}
      />
    </AppShell>
  )
}

export default ReceptionistDashboard
