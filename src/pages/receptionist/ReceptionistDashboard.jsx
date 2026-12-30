import { format } from 'date-fns'
import { CalendarCheck, ClipboardCheck, Clock, Ticket } from 'lucide-react'
import { useApp } from '../../context/useApp'
import { DashboardCard, EmptyState, StatusBadge } from '../../components/common'
import AppShell from '../../components/layout/AppShell'

const TODAY_ISO = format(new Date(), 'yyyy-MM-dd')
const CHECKED_IN_STATUSES = new Set(['WAITING', 'CALLED', 'IN_CONSULTATION'])

/**
 * Starter Receptionist Dashboard showing clinic-wide check-ins and active queue tokens.
 */
function ReceptionistDashboard() {
  const { currentUser, appointments, queueTokens, patients, doctors } = useApp()

  const todayAppointments = appointments.filter((appt) => appt.date === TODAY_ISO)
  const checkedInCount = todayAppointments.filter((appt) =>
    CHECKED_IN_STATUSES.has(appt.status)
  ).length
  const waitingCount = todayAppointments.filter((appt) => appt.status === 'WAITING').length

  const todayTokens = queueTokens.filter((token) => token.queueDate === TODAY_ISO)
  const servingToken =
    todayTokens.find((t) => t.status === 'IN_CONSULTATION') ??
    todayTokens.find((t) => t.status === 'CALLED') ??
    null

  return (
    <AppShell title="Receptionist Dashboard">
      <section className="rounded-card border border-border bg-surface p-5 shadow-card">
        <h2 className="font-display text-lg font-bold text-navy">
          Front Desk Overview · {currentUser?.name ?? 'Receptionist'}
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          Monitor daily clinic arrivals, waiting patients, and active queue tokens.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Today's Appointments"
          value={todayAppointments.length}
          icon={CalendarCheck}
          description={TODAY_ISO}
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
          description="Awaiting token call"
          color="warning"
        />
        <DashboardCard
          title="Currently Serving"
          value={servingToken ? servingToken.tokenNumber : 'None'}
          icon={Ticket}
          description={servingToken ? servingToken.status.replace('_', ' ') : 'No active call'}
          color="info"
        />
      </section>

      <section className="rounded-card border border-border bg-surface p-6 shadow-card">
        <h3 className="font-display text-base font-bold text-navy">
          Active Queue Tokens Today
        </h3>

        {todayTokens.length > 0 ? (
          <ul className="mt-4 divide-y divide-border rounded-control border border-border">
            {todayTokens.map((token) => {
              const patient = patients.find((p) => p.id === token.patientId)
              const doctor = doctors.find((d) => d.id === token.doctorId)
              return (
                <li
                  key={token.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                >
                  <div>
                    <span className="font-mono text-xs font-bold text-primary">
                      {token.tokenNumber}
                    </span>{' '}
                    <span className="font-semibold text-navy">
                      {patient ? patient.name : token.patientId}
                    </span>
                    <p className="text-xs text-text-muted">
                      {doctor ? doctor.name : token.doctorId}
                    </p>
                  </div>
                  <StatusBadge status={token.status} size="sm" />
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="mt-4">
            <EmptyState
              icon={Ticket}
              title="No queue tokens issued yet"
              description="Seeded queue tokens connect on Day 5, and live walk-in check-in + token generation launch in Phase 2."
            />
          </div>
        )}
      </section>
    </AppShell>
  )
}

export default ReceptionistDashboard
