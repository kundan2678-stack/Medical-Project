import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Megaphone,
  Play,
  Stethoscope,
  Users,
} from 'lucide-react'
import { useApp } from '../../context/useApp'
import useCurrentDate from '../../hooks/useCurrentDate'
import { ACTIVE_SLOT_STATUSES } from '../../utils/appointmentRules'
import { formatTimeSlotLabel } from '../../utils/dateHelpers'
import { getNextWaitingToken } from '../../utils/queueRules'
import { Button, DashboardCard, EmptyState, StatusBadge } from '../../components/common'
import DoctorAppointmentDetailsModal from '../../components/doctors/DoctorAppointmentDetailsModal'
import AppShell from '../../components/layout/AppShell'

const STATUS_BAR_SEGMENTS = [
  { key: 'BOOKED', label: 'Booked', barClass: 'bg-info' },
  { key: 'WAITING', label: 'Waiting', barClass: 'bg-warning' },
  { key: 'CALLED', label: 'Called', barClass: 'bg-accent' },
  { key: 'IN_CONSULTATION', label: 'In Consultation', barClass: 'bg-secondary' },
  { key: 'COMPLETED', label: 'Completed', barClass: 'bg-success' },
  { key: 'CANCELLED', label: 'Cancelled', barClass: 'bg-error' },
]

/**
 * Upgraded Doctor Dashboard using `useCurrentDate()`, CSS status distribution bar,
 * quick links, and live consultation call/complete controls.
 */
function DoctorDashboard() {
  const {
    currentUser,
    currentDoctor,
    doctors,
    appointments,
    patients,
    queueTokens,
    callNextPatient,
    startConsultation,
    completeConsultation,
  } = useApp()
  const todayIso = useCurrentDate()

  const [actionFeedback, setActionFeedback] = useState(null)
  const [actionBusy, setActionBusy] = useState(false)
  const [selectedAppt, setSelectedAppt] = useState(null)

  const missingDoctorRecord = doctors.length > 0 && !currentDoctor

  const patientsById = useMemo(
    () => new Map(patients.map((p) => [p.id, p])),
    [patients]
  )
  const tokensById = useMemo(
    () => new Map(queueTokens.map((t) => [t.id, t])),
    [queueTokens]
  )

  const doctorAppointments = useMemo(
    () =>
      currentDoctor
        ? appointments.filter((appt) => appt.doctorId === currentDoctor.id)
        : [],
    [appointments, currentDoctor]
  )

  const todayAppointments = useMemo(
    () =>
      [...doctorAppointments]
        .filter((appt) => appt.date === todayIso)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [doctorAppointments, todayIso]
  )

  const uniquePatientsCount = new Set(doctorAppointments.map((appt) => appt.patientId)).size
  const completedCount = doctorAppointments.filter((appt) => appt.status === 'COMPLETED').length
  const pendingCount = doctorAppointments.filter((appt) =>
    ACTIVE_SLOT_STATUSES.includes(appt.status)
  ).length

  const nextWaitingToken = useMemo(
    () =>
      currentDoctor
        ? getNextWaitingToken({
            doctorId: currentDoctor.id,
            queueDate: todayIso,
            queueTokens,
          })
        : null,
    [currentDoctor, todayIso, queueTokens]
  )

  const activeConsultAppt = useMemo(
    () =>
      todayAppointments.find((a) => a.status === 'IN_CONSULTATION') ??
      todayAppointments.find((a) => a.status === 'CALLED') ??
      null,
    [todayAppointments]
  )

  const statusCounts = useMemo(() => {
    const counts = Object.fromEntries(STATUS_BAR_SEGMENTS.map((seg) => [seg.key, 0]))
    doctorAppointments.forEach((appt) => {
      if (counts[appt.status] !== undefined) {
        counts[appt.status] += 1
      }
    })
    return counts
  }, [doctorAppointments])

  const handleAction = async (fn, labelBuilder) => {
    setActionBusy(true)
    try {
      const result = await fn()
      if (!result.ok) {
        setActionFeedback({ type: 'error', text: result.error })
        return
      }
      setActionFeedback({ type: 'success', text: labelBuilder(result.data) })
    } finally {
      setActionBusy(false)
    }
  }

  return (
    <AppShell title="Doctor Dashboard">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-5 shadow-card">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-lg font-bold text-navy">
              {currentUser?.name ?? 'Doctor Workspace'}
            </h2>
            {currentDoctor && (
              <StatusBadge
                status={currentDoctor.available ? 'ACTIVE' : 'UNAVAILABLE'}
                size="sm"
              />
            )}
          </div>
          <p className="mt-1 text-sm text-text-muted">
            {currentDoctor
              ? `${currentDoctor.specialty} · ${currentDoctor.experience} yrs experience`
              : 'Today’s consultation schedule and patient queue overview.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/doctor/schedule"
            className="inline-flex items-center gap-2 rounded-control border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-background"
          >
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            <span>Schedule &amp; Availability</span>
          </Link>
          <Link
            to="/doctor/queue"
            className="inline-flex items-center gap-2 rounded-control bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>Waiting Queue</span>
          </Link>
        </div>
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
              description={todayIso}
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

          {actionFeedback && (
            <div
              role={actionFeedback.type === 'error' ? 'alert' : 'status'}
              className={`flex items-center gap-2 rounded-card border px-4 py-3 text-sm ${
                actionFeedback.type === 'error'
                  ? 'border-error/30 bg-error/10 text-error'
                  : 'border-success/30 bg-success/10 text-navy'
              }`}
            >
              {actionFeedback.type === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
              )}
              <span>{actionFeedback.text}</span>
            </div>
          )}

          {/* Quick Consultation Controls & Status Distribution */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-navy">
                  Live Queue Control
                </h3>
                {activeConsultAppt && <StatusBadge status={activeConsultAppt.status} size="sm" />}
              </div>

              {activeConsultAppt ? (
                <div className="rounded-control border border-border bg-background p-4 space-y-3">
                  <div>
                    <p className="text-sm font-bold text-navy">
                      {patientsById.get(activeConsultAppt.patientId)?.name ??
                        activeConsultAppt.patientId}
                    </p>
                    <p className="text-xs text-text-muted">
                      {activeConsultAppt.tokenId
                        ? `Token ${tokensById.get(activeConsultAppt.tokenId)?.tokenNumber ?? ''}`
                        : formatTimeSlotLabel(activeConsultAppt.time)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeConsultAppt.status === 'CALLED' && (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={actionBusy}
                        onClick={() =>
                          handleAction(
                            () => startConsultation(activeConsultAppt.id),
                            () => 'Consultation started.'
                          )
                        }
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Start Consultation</span>
                      </Button>
                    )}
                    {activeConsultAppt.status === 'IN_CONSULTATION' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={actionBusy}
                        onClick={() =>
                          handleAction(
                            () => completeConsultation(activeConsultAppt.id),
                            () => 'Consultation marked Completed.'
                          )
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Complete Consultation</span>
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedAppt(activeConsultAppt)}
                    >
                      View Details
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="rounded-control border border-border bg-background p-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-text-muted">
                    {nextWaitingToken
                      ? `Next waiting patient: ${nextWaitingToken.tokenNumber}`
                      : 'No waiting patients queued for today.'}
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    loading={actionBusy}
                    disabled={!nextWaitingToken || !currentDoctor}
                    onClick={() =>
                      handleAction(
                        () => callNextPatient(currentDoctor.id, todayIso),
                        (data) => `Called token ${data.token?.tokenNumber ?? ''}.`
                      )
                    }
                  >
                    <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Call Next Patient</span>
                  </Button>
                </div>
              )}
            </section>

            <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-navy">
                  Appointment Status Breakdown
                </h3>
                <span className="text-xs font-medium text-text-muted">
                  {doctorAppointments.length} total
                </span>
              </div>

              <div className="flex h-3 w-full overflow-hidden rounded-full bg-background">
                {doctorAppointments.length > 0 &&
                  STATUS_BAR_SEGMENTS.map((seg) => {
                    const count = statusCounts[seg.key]
                    if (!count) return null
                    const widthPct = (count / doctorAppointments.length) * 100
                    return (
                      <div
                        key={seg.key}
                        style={{ width: `${widthPct}%` }}
                        className={seg.barClass}
                        title={`${seg.label}: ${count}`}
                      />
                    )
                  })}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                {STATUS_BAR_SEGMENTS.map((seg) => (
                  <div key={seg.key} className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${seg.barClass}`} />
                    <span className="text-text-muted">{seg.label}:</span>
                    <span className="font-mono font-semibold text-navy">
                      {statusCounts[seg.key]}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="rounded-card border border-border bg-surface p-6 shadow-card">
            <h3 className="font-display text-base font-bold text-navy">
              Today&apos;s Consultation Schedule
            </h3>
            {todayAppointments.length > 0 ? (
              <ul className="mt-4 divide-y divide-border rounded-control border border-border">
                {todayAppointments.map((appt) => {
                  const patient = patientsById.get(appt.patientId)
                  const token = appt.tokenId ? tokensById.get(appt.tokenId) : null
                  return (
                    <li
                      key={appt.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-navy">
                          {patient ? patient.name : appt.patientId}
                        </p>
                        <p className="font-mono text-xs text-text-muted">
                          {formatTimeSlotLabel(appt.time)}
                          {token ? ` · ${token.tokenNumber}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={appt.status} size="sm" />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedAppt(appt)}
                        >
                          Details
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="mt-4">
                <EmptyState
                  icon={Stethoscope}
                  title="No appointments scheduled today"
                  description="Check Upcoming or adjust your availability under Schedule & Availability."
                />
              </div>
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

export default DoctorDashboard
