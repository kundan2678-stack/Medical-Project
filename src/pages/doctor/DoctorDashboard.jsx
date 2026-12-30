import { format } from 'date-fns'
import { CalendarCheck, CheckCircle2, Clock, Stethoscope, Users } from 'lucide-react'
import { useApp } from '../../context/useApp'
import { DashboardCard, EmptyState, StatusBadge } from '../../components/common'
import AppShell from '../../components/layout/AppShell'

const TODAY_ISO = format(new Date(), 'yyyy-MM-dd')
const PENDING_STATUSES = new Set(['BOOKED', 'WAITING', 'CALLED', 'IN_CONSULTATION'])

/**
 * Starter Doctor Dashboard matching logged-in demo User to Doctor via `email`.
 */
function DoctorDashboard() {
  const { currentUser, doctors, appointments, patients } = useApp()

  const doctorRecord = doctors.find((doc) => doc.email === currentUser?.email) ?? null
  const missingDoctorRecord = doctors.length > 0 && !doctorRecord

  const doctorAppointments = doctorRecord
    ? appointments.filter((appt) => appt.doctorId === doctorRecord.id)
    : []

  const todayAppointments = doctorAppointments.filter((appt) => appt.date === TODAY_ISO)
  const uniquePatientsCount = new Set(doctorAppointments.map((appt) => appt.patientId)).size
  const completedCount = doctorAppointments.filter((appt) => appt.status === 'COMPLETED').length
  const pendingCount = doctorAppointments.filter((appt) =>
    PENDING_STATUSES.has(appt.status)
  ).length

  return (
    <AppShell title="Doctor Dashboard">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-5 shadow-card">
        <div>
          <h2 className="font-display text-lg font-bold text-navy">
            {currentUser?.name ?? 'Doctor Workspace'}
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            {doctorRecord
              ? `${doctorRecord.specialty} · ${doctorRecord.experience} yrs experience`
              : 'Today’s consultation schedule and patient queue overview.'}
          </p>
        </div>
        <StatusBadge status={doctorRecord?.available === false ? 'INACTIVE' : 'ACTIVE'} />
      </section>

      {missingDoctorRecord ? (
        <EmptyState
          icon={Stethoscope}
          title="No matching doctor profile found"
          description="Your demo user email did not match any doctor record in local data. Try Reset Demo Data to restore default profiles."
        />
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <DashboardCard
              title="Today's Appointments"
              value={todayAppointments.length}
              icon={CalendarCheck}
              description={TODAY_ISO}
              color="primary"
            />
            <DashboardCard
              title="Total Patients"
              value={uniquePatientsCount}
              icon={Users}
              description="Unique patients scheduled"
              color="secondary"
            />
            <DashboardCard
              title="Completed Appointments"
              value={completedCount}
              icon={CheckCircle2}
              description="Visits finished"
              color="success"
            />
            <DashboardCard
              title="Pending Appointments"
              value={pendingCount}
              icon={Clock}
              description="Booked or in queue"
              color="warning"
            />
          </section>

          <section className="rounded-card border border-border bg-surface p-6 shadow-card">
            <h3 className="font-display text-base font-bold text-navy">
              Today&apos;s Consultation Preview
            </h3>
            {todayAppointments.length > 0 ? (
              <ul className="mt-4 divide-y divide-border rounded-control border border-border">
                {todayAppointments.map((appt) => {
                  const patient = patients.find((p) => p.id === appt.patientId)
                  return (
                    <li
                      key={appt.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-navy">
                          {patient ? patient.name : appt.patientId}
                        </p>
                        <p className="font-mono text-xs text-text-muted">{appt.time}</p>
                      </div>
                      <StatusBadge status={appt.status} size="sm" />
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="mt-4">
                <EmptyState
                  icon={Stethoscope}
                  title="No appointments scheduled yet"
                  description="Seeded clinic appointments load on Day 5, and full consultation management launches in Phase 2."
                />
              </div>
            )}
          </section>
        </>
      )}
    </AppShell>
  )
}

export default DoctorDashboard
