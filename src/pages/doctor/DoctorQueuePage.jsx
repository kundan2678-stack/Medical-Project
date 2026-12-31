import { useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Megaphone, Stethoscope, Users } from 'lucide-react'
import { useApp } from '../../context/useApp'
import useCurrentDate from '../../hooks/useCurrentDate'
import { formatDisplayDate } from '../../utils/dateHelpers'
import { getNextWaitingToken, sortWaitingTokens } from '../../utils/queueRules'
import { Button, EmptyState, StatusBadge } from '../../components/common'
import DoctorAppointmentDetailsModal from '../../components/doctors/DoctorAppointmentDetailsModal'
import AppShell from '../../components/layout/AppShell'
import QueueTokenList from '../../components/queue/QueueTokenList'

/**
 * Doctor Waiting Patients & Consultation Queue page (`/doctor/queue`).
 */
function DoctorQueuePage() {
  const {
    currentUser,
    currentDoctor,
    appointments,
    patients,
    queueTokens,
    callNextPatient,
    startConsultation,
    completeConsultation,
  } = useApp()
  const todayIso = useCurrentDate()

  const [actionMessage, setActionMessage] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [selectedAppt, setSelectedAppt] = useState(null)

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

  const todayTokens = useMemo(() => {
    if (!currentDoctor) return []
    const filtered = queueTokens.filter(
      (t) =>
        t.doctorId === currentDoctor.id &&
        t.queueDate === todayIso &&
        t.status !== 'CANCELLED'
    )
    return sortWaitingTokens(filtered)
  }, [queueTokens, currentDoctor, todayIso])

  const nextWaiting = useMemo(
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

  const activeConsultToken = useMemo(
    () =>
      todayTokens.find((t) => t.status === 'IN_CONSULTATION') ??
      todayTokens.find((t) => t.status === 'CALLED') ??
      null,
    [todayTokens]
  )

  const runQueueAction = async (actionFn, busyKey, successText) => {
    setBusyId(busyKey)
    try {
      const result = await actionFn()
      if (!result.ok) {
        setActionMessage({ type: 'error', text: result.error })
        return
      }
      setActionMessage({ type: 'success', text: successText(result.data) })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <AppShell title="Waiting Patients Queue">
      {!currentDoctor ? (
        <EmptyState
          icon={Stethoscope}
          title="No matching doctor profile found"
          description={`No doctor record matched ${currentUser?.email ?? 'this user'}.`}
        />
      ) : (
        <>
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-5 shadow-card">
            <div>
              <h2 className="font-display text-lg font-bold text-navy">
                {currentDoctor.name} — Queue for {formatDisplayDate(todayIso)}
              </h2>
              <p className="mt-1 text-sm text-text-muted">
                {activeConsultToken
                  ? `Active token: ${activeConsultToken.tokenNumber} (${activeConsultToken.status.replace('_', ' ')})`
                  : nextWaiting
                    ? `Next waiting token: ${nextWaiting.tokenNumber}`
                    : 'No waiting patients queued right now.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {activeConsultToken && <StatusBadge status={activeConsultToken.status} />}
              <Button
                variant="primary"
                loading={busyId === 'call-next'}
                disabled={!nextWaiting || Boolean(activeConsultToken)}
                onClick={() =>
                  runQueueAction(
                    () => callNextPatient(currentDoctor.id, todayIso),
                    'call-next',
                    (data) => `Called token ${data.token?.tokenNumber ?? ''}.`
                  )
                }
              >
                <Megaphone className="h-4 w-4" aria-hidden="true" />
                <span>Call Next Patient</span>
              </Button>
            </div>
          </section>

          {actionMessage && (
            <div
              role={actionMessage.type === 'error' ? 'alert' : 'status'}
              className={`flex items-center gap-2 rounded-card border px-4 py-3 text-sm ${
                actionMessage.type === 'error'
                  ? 'border-error/30 bg-error/10 text-error'
                  : 'border-success/30 bg-success/10 text-navy'
              }`}
            >
              {actionMessage.type === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
              )}
              <span>{actionMessage.text}</span>
            </div>
          )}

          {todayTokens.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No checked-in patients today"
              description="Checked-in and walk-in patients assigned a queue token will appear here in token order."
            />
          ) : (
            <QueueTokenList
              tokens={todayTokens}
              appointmentsById={appointmentsById}
              patientsById={patientsById}
              busyId={busyId}
              onView={setSelectedAppt}
              onStartConsultation={(apptId) =>
                runQueueAction(
                  () => startConsultation(apptId),
                  apptId,
                  (data) =>
                    `Consultation started for ${data.token?.tokenNumber ?? data.appointment.id}.`
                )
              }
              onCompleteConsultation={(apptId) =>
                runQueueAction(
                  () => completeConsultation(apptId),
                  apptId,
                  (data) =>
                    `Completed consultation for ${data.token?.tokenNumber ?? data.appointment.id}.`
                )
              }
            />
          )}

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

export default DoctorQueuePage
