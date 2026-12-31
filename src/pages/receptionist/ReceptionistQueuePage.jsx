import { useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Megaphone,
  Ticket,
  UserPlus,
  XCircle,
} from 'lucide-react'
import { useApp } from '../../context/useApp'
import useCurrentDate from '../../hooks/useCurrentDate'
import { formatDisplayDate, formatTimeSlotLabel } from '../../utils/dateHelpers'
import { getNextWaitingToken, sortWaitingTokens } from '../../utils/queueRules'
import { Button, EmptyState, Modal, StatusBadge } from '../../components/common'
import DoctorAppointmentDetailsModal from '../../components/doctors/DoctorAppointmentDetailsModal'
import AppShell from '../../components/layout/AppShell'
import QueueTokenList from '../../components/queue/QueueTokenList'

/**
 * Receptionist Clinic Queue workspace (`/receptionist/queue`).
 * Supports doctor/date filtering, today-only check-in token generation, Call Next,
 * consultation progress updates, and queue entry cancellation.
 */
function ReceptionistQueuePage() {
  const {
    doctors,
    patients,
    appointments,
    queueTokens,
    checkInAppointment,
    callNextPatient,
    startConsultation,
    completeConsultation,
    cancelQueueEntry,
  } = useApp()
  const todayIso = useCurrentDate()
  const doctorFilterId = useId()
  const dateFilterId = useId()

  const [selectedDoctorId, setSelectedDoctorId] = useState('')
  const [selectedDate, setSelectedDate] = useState(() => todayIso)
  const [actionFeedback, setActionFeedback] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const [detailsAppt, setDetailsAppt] = useState(null)
  const [cancelTargetAppt, setCancelTargetAppt] = useState(null)

  const doctorsById = useMemo(
    () => new Map(doctors.map((d) => [d.id, d])),
    [doctors]
  )
  const patientsById = useMemo(
    () => new Map(patients.map((p) => [p.id, p])),
    [patients]
  )
  const appointmentsById = useMemo(
    () => new Map(appointments.map((a) => [a.id, a])),
    [appointments]
  )
  const tokensById = useMemo(
    () => new Map(queueTokens.map((t) => [t.id, t])),
    [queueTokens]
  )

  const bookedAppointments = useMemo(() => {
    return [...appointments]
      .filter(
        (appt) =>
          appt.status === 'BOOKED' &&
          appt.date === selectedDate &&
          (!selectedDoctorId || appt.doctorId === selectedDoctorId)
      )
      .sort((a, b) => a.time.localeCompare(b.time))
  }, [appointments, selectedDate, selectedDoctorId])

  const dateTokens = useMemo(() => {
    const filtered = queueTokens.filter(
      (token) =>
        token.queueDate === selectedDate &&
        token.status !== 'CANCELLED' &&
        (!selectedDoctorId || token.doctorId === selectedDoctorId)
    )
    return sortWaitingTokens(filtered)
  }, [queueTokens, selectedDate, selectedDoctorId])

  const nextWaitingForSelectedDoctor = useMemo(() => {
    if (!selectedDoctorId) return null
    return getNextWaitingToken({
      doctorId: selectedDoctorId,
      queueDate: selectedDate,
      queueTokens,
    })
  }, [selectedDoctorId, selectedDate, queueTokens])

  const isTodaySelected = selectedDate === todayIso

  const runAction = async (fn, busyKey, successBuilder) => {
    setBusyId(busyKey)
    try {
      const result = await fn()
      if (!result.ok) {
        setActionFeedback({ type: 'error', text: result.error })
        return false
      }
      setActionFeedback({ type: 'success', text: successBuilder(result.data) })
      return true
    } finally {
      setBusyId(null)
    }
  }

  return (
    <AppShell title="Clinic Queue Management">
      <section className="rounded-card border border-border bg-surface p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-navy">
              Doctor-Wise Queue &amp; Check-In Desk
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              Check in today&apos;s booked visits to issue queue tokens, call the next
              patient, or update consultation statuses.
            </p>
          </div>

          <Link
            to="/receptionist/walk-in"
            className="inline-flex items-center gap-2 rounded-control bg-secondary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-secondary/90"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Register Walk-In</span>
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:items-end">
          <div className="space-y-1">
            <label
              htmlFor={doctorFilterId}
              className="block text-xs font-semibold text-text-muted"
            >
              Filter by Doctor
            </label>
            <select
              id={doctorFilterId}
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
              className="w-full rounded-control border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            >
              <option value="">All Doctors</option>
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.name} ({doc.specialty})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor={dateFilterId}
              className="block text-xs font-semibold text-text-muted"
            >
              Queue Date
            </label>
            <input
              id={dateFilterId}
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (!e.target.value) return
                setSelectedDate(e.target.value)
              }}
              className="w-full rounded-control border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {selectedDate !== todayIso && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedDate(todayIso)}
              >
                Jump to Today
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              loading={busyId === 'call-next'}
              disabled={!selectedDoctorId || !isTodaySelected || !nextWaitingForSelectedDoctor}
              onClick={() =>
                runAction(
                  () => callNextPatient(selectedDoctorId, selectedDate),
                  'call-next',
                  (data) => `Called token ${data.token?.tokenNumber ?? ''}.`
                )
              }
            >
              <Megaphone className="h-4 w-4" aria-hidden="true" />
              <span>
                {selectedDoctorId ? 'Call Next Patient' : 'Select Doctor to Call Next'}
              </span>
            </Button>
          </div>
        </div>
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

      {/* Booked Appointments Ready for Check-In */}
      <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-navy">
              Booked Appointments ({formatDisplayDate(selectedDate)})
            </h3>
            {!isTodaySelected && (
              <p className="mt-0.5 text-xs text-warning font-medium">
                Check-in is restricted strictly to today ({todayIso}). View and Cancel
                remain available.
              </p>
            )}
          </div>
          <span className="rounded-sm-token bg-background px-2.5 py-1 text-xs font-semibold text-text-muted">
            {bookedAppointments.length} awaiting check-in
          </span>
        </div>

        {bookedAppointments.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="No booked appointments awaiting check-in"
            description="All scheduled visits for this filter have already checked in or none are booked."
          />
        ) : (
          <ul className="divide-y divide-border rounded-control border border-border">
            {bookedAppointments.map((appt) => {
              const patient = patientsById.get(appt.patientId)
              const doctor = doctorsById.get(appt.doctorId)
              const checkInDisabled = !isTodaySelected

              return (
                <li
                  key={appt.id}
                  className="flex flex-col justify-between gap-3 px-4 py-3.5 text-sm sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-semibold text-navy">
                      {patient ? patient.name : appt.patientId}
                    </p>
                    <p className="text-xs text-text-muted">
                      {doctor ? doctor.name : appt.doctorId} ·{' '}
                      <span className="font-mono">{formatTimeSlotLabel(appt.time)}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={appt.status} size="sm" />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDetailsAppt(appt)}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>View</span>
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={checkInDisabled}
                      loading={busyId === appt.id}
                      title={
                        checkInDisabled
                          ? `Scheduled for ${appt.date} — check-in opens on that day`
                          : 'Check in patient and generate token'
                      }
                      onClick={() =>
                        runAction(
                          () => checkInAppointment(appt.id),
                          appt.id,
                          (data) =>
                            `Checked in ${patient?.name ?? 'patient'} — issued token ${data.token.tokenNumber}.`
                        )
                      }
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {checkInDisabled
                          ? `Scheduled for ${appt.date}`
                          : 'Check In & Issue Token'}
                      </span>
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setCancelTargetAppt(appt)}
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Cancel</span>
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* Active & Completed Queue Tokens */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-navy">
            Queue Tokens ({formatDisplayDate(selectedDate)})
          </h3>
          <span className="text-xs font-semibold text-text-muted">
            {dateTokens.length} active/completed token(s)
          </span>
        </div>

        {dateTokens.length === 0 ? (
          <EmptyState
            icon={Ticket}
            title="No queue tokens for this filter"
            description="Check in a booked patient above or register a walk-in to generate a queue token."
          />
        ) : (
          <QueueTokenList
            tokens={dateTokens}
            appointmentsById={appointmentsById}
            patientsById={patientsById}
            doctorsById={doctorsById}
            showDoctor={!selectedDoctorId}
            canCancel
            busyId={busyId}
            onView={setDetailsAppt}
            onStartConsultation={(apptId) =>
              runAction(
                () => startConsultation(apptId),
                apptId,
                (data) => `Started consultation for ${data.token?.tokenNumber ?? apptId}.`
              )
            }
            onCompleteConsultation={(apptId) =>
              runAction(
                () => completeConsultation(apptId),
                apptId,
                (data) => `Completed visit for ${data.token?.tokenNumber ?? apptId}.`
              )
            }
            onCancelEntry={setCancelTargetAppt}
          />
        )}
      </section>

      <DoctorAppointmentDetailsModal
        isOpen={Boolean(detailsAppt)}
        onClose={() => setDetailsAppt(null)}
        appointment={detailsAppt}
        patient={detailsAppt ? patientsById.get(detailsAppt.patientId) ?? null : null}
        doctor={detailsAppt ? doctorsById.get(detailsAppt.doctorId) ?? null : null}
        token={detailsAppt?.tokenId ? tokensById.get(detailsAppt.tokenId) ?? null : null}
      />

      <Modal
        isOpen={Boolean(cancelTargetAppt)}
        onClose={() => setCancelTargetAppt(null)}
        title="Cancel Appointment / Queue Entry?"
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelTargetAppt(null)}>
              Keep Entry
            </Button>
            <Button
              variant="danger"
              loading={busyId === cancelTargetAppt?.id}
              onClick={async () => {
                if (!cancelTargetAppt) return
                const ok = await runAction(
                  () => cancelQueueEntry(cancelTargetAppt.id),
                  cancelTargetAppt.id,
                  () => 'Appointment and linked queue entry cancelled.'
                )
                if (ok) setCancelTargetAppt(null)
              }}
            >
              Confirm Cancel
            </Button>
          </>
        }
      >
        <p className="text-text-muted">
          Cancel{' '}
          <strong className="text-navy">
            {cancelTargetAppt
              ? patientsById.get(cancelTargetAppt.patientId)?.name ??
                cancelTargetAppt.patientId
              : ''}
          </strong>
          &apos;s visit? Any linked waiting or called queue token will also be marked
          Cancelled.
        </p>
      </Modal>
    </AppShell>
  )
}

export default ReceptionistQueuePage
