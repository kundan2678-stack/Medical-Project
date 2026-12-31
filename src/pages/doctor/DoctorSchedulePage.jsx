import { useMemo, useState } from 'react'
import { CalendarCheck, Eye, Stethoscope, Ticket } from 'lucide-react'
import { useApp } from '../../context/useApp'
import useCurrentDate from '../../hooks/useCurrentDate'
import { ACTIVE_SLOT_STATUSES } from '../../utils/appointmentRules'
import { formatDisplayDate, formatTimeSlotLabel } from '../../utils/dateHelpers'
import { Button, EmptyState, StatusBadge } from '../../components/common'
import AvailabilityManager from '../../components/doctors/AvailabilityManager'
import DoctorAppointmentDetailsModal from '../../components/doctors/DoctorAppointmentDetailsModal'
import AppShell from '../../components/layout/AppShell'

const SCHEDULE_TABS = [
  { id: 'TODAY', label: 'Today' },
  { id: 'UPCOMING', label: 'Upcoming' },
  { id: 'HISTORY', label: 'History' },
]

/**
 * Doctor Schedule & Availability workspace (`/doctor/schedule`).
 */
function DoctorSchedulePage() {
  const { currentUser, currentDoctor, appointments, patients, queueTokens } = useApp()
  const todayIso = useCurrentDate()
  const [activeTab, setActiveTab] = useState('TODAY')
  const [selectedAppt, setSelectedAppt] = useState(null)

  const patientsById = useMemo(
    () => new Map(patients.map((p) => [p.id, p])),
    [patients]
  )
  const tokensById = useMemo(
    () => new Map(queueTokens.map((t) => [t.id, t])),
    [queueTokens]
  )

  const doctorAppointments = useMemo(() => {
    if (!currentDoctor) return []
    return appointments.filter((appt) => appt.doctorId === currentDoctor.id)
  }, [appointments, currentDoctor])

  const tabCounts = useMemo(
    () => ({
      TODAY: doctorAppointments.filter((a) => a.date === todayIso).length,
      UPCOMING: doctorAppointments.filter(
        (a) => a.date > todayIso && ACTIVE_SLOT_STATUSES.includes(a.status)
      ).length,
      HISTORY: doctorAppointments.filter(
        (a) =>
          a.date < todayIso || a.status === 'COMPLETED' || a.status === 'CANCELLED'
      ).length,
    }),
    [doctorAppointments, todayIso]
  )

  const filteredAppointments = useMemo(() => {
    const list = doctorAppointments.filter((appt) => {
      if (activeTab === 'TODAY') return appt.date === todayIso
      if (activeTab === 'UPCOMING') {
        return appt.date > todayIso && ACTIVE_SLOT_STATUSES.includes(appt.status)
      }
      return (
        appt.date < todayIso ||
        appt.status === 'COMPLETED' ||
        appt.status === 'CANCELLED'
      )
    })
    return [...list].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
  }, [doctorAppointments, activeTab, todayIso])

  return (
    <AppShell title="Today's Schedule & Availability">
      {!currentDoctor ? (
        <EmptyState
          icon={Stethoscope}
          title="No matching doctor profile found"
          description={`No clinic doctor profile is linked to ${currentUser?.email ?? 'your account'}. Contact an administrator to link your profile.`}
        />
      ) : (
        <>
          <AvailabilityManager doctor={currentDoctor} />

          <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-base font-bold text-navy">
                Appointment Schedule
              </h3>

              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Doctor schedule views">
                {SCHEDULE_TABS.map((tab) => {
                  const active = activeTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-control px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-primary text-white'
                          : 'bg-background text-text-muted hover:text-navy'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`rounded-sm-token px-1.5 py-0.5 text-[10px] ${
                          active ? 'bg-white/20 text-white' : 'bg-surface text-text-muted'
                        }`}
                      >
                        {tabCounts[tab.id]}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {filteredAppointments.length === 0 ? (
              <EmptyState
                icon={CalendarCheck}
                title="No appointments in this view"
                description="Switch tabs above to review Today, Upcoming, or Historical consultations."
              />
            ) : (
              <ul className="divide-y divide-border rounded-control border border-border">
                {filteredAppointments.map((appt) => {
                  const patient = patientsById.get(appt.patientId)
                  const token = appt.tokenId ? tokensById.get(appt.tokenId) : null
                  return (
                    <li
                      key={appt.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-navy">
                            {patient ? patient.name : appt.patientId}
                          </p>
                          {appt.isWalkIn && (
                            <span className="rounded-sm-token bg-secondary/10 px-2 py-0.5 text-[10px] font-semibold text-secondary">
                              Walk-In
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-text-muted">
                          {formatDisplayDate(appt.date)} ·{' '}
                          <span className="font-mono">{formatTimeSlotLabel(appt.time)}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {token && (
                          <span className="inline-flex items-center gap-1 rounded-sm-token bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                            <Ticket className="h-3 w-3" aria-hidden="true" />
                            {token.tokenNumber}
                          </span>
                        )}
                        <StatusBadge status={appt.status} size="sm" />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedAppt(appt)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Details</span>
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <DoctorAppointmentDetailsModal
            isOpen={Boolean(selectedAppt)}
            onClose={() => setSelectedAppt(null)}
            appointment={selectedAppt}
            patient={selectedAppt ? patientsById.get(selectedAppt.patientId) ?? null : null}
            doctor={currentDoctor}
            token={selectedAppt?.tokenId ? tokensById.get(selectedAppt.tokenId) ?? null : null}
          />
        </>
      )}
    </AppShell>
  )
}

export default DoctorSchedulePage
