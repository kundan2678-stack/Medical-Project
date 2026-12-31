import { CheckCircle2, Eye, Play, Ticket, UserCheck, XCircle } from 'lucide-react'
import { formatTimeSlotLabel } from '../../utils/dateHelpers'
import { Button, StatusBadge } from '../common'

/**
 * Reusable queue list showing token numbers, patient info, status, and role workflow actions.
 */
function QueueTokenList({
  tokens = [],
  appointmentsById = new Map(),
  patientsById = new Map(),
  doctorsById = new Map(),
  showDoctor = false,
  canCancel = false,
  busyId = null,
  onView,
  onStartConsultation,
  onCompleteConsultation,
  onCancelEntry,
}) {
  return (
    <ul className="divide-y divide-border rounded-card border border-border bg-surface shadow-card">
      {tokens.map((token) => {
        const appt = appointmentsById.get(token.appointmentId)
        const patient = patientsById.get(token.patientId)
        const doctor = doctorsById.get(token.doctorId)
        const isBusy = busyId === token.appointmentId

        return (
          <li
            key={token.id}
            className="flex flex-col justify-between gap-3 px-4 py-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-10 shrink-0 items-center gap-1.5 rounded-control bg-primary/10 px-3 font-mono text-xs font-bold text-primary">
                <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{token.tokenNumber}</span>
              </div>

              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-semibold text-navy">
                    {patient ? patient.name : token.patientId}
                  </p>
                  {appt?.isWalkIn && (
                    <span className="inline-flex items-center gap-1 rounded-sm-token bg-secondary/10 px-2 py-0.5 text-[10px] font-semibold text-secondary">
                      <UserCheck className="h-3 w-3" aria-hidden="true" />
                      Walk-In
                    </span>
                  )}
                </div>

                <p className="text-xs text-text-muted">
                  {showDoctor && doctor ? `${doctor.name} · ` : ''}
                  {appt ? formatTimeSlotLabel(appt.time) : token.queueDate}
                  {patient ? ` · ${patient.age} yrs · ${patient.phone}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={token.status} size="sm" />

              {appt && onView && (
                <Button variant="ghost" size="sm" onClick={() => onView(appt)}>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View</span>
                </Button>
              )}

              {appt &&
                (token.status === 'CALLED' || token.status === 'WAITING') &&
                onStartConsultation && (
                  <Button
                    variant="primary"
                    size="sm"
                    loading={isBusy}
                    onClick={() => onStartConsultation(appt.id)}
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Start</span>
                  </Button>
                )}

              {appt && token.status === 'IN_CONSULTATION' && onCompleteConsultation && (
                <Button
                  variant="secondary"
                  size="sm"
                  loading={isBusy}
                  onClick={() => onCompleteConsultation(appt.id)}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Complete</span>
                </Button>
              )}

              {appt &&
                canCancel &&
                (token.status === 'WAITING' || token.status === 'CALLED') &&
                onCancelEntry && (
                  <Button
                    variant="danger"
                    size="sm"
                    loading={isBusy}
                    onClick={() => onCancelEntry(appt)}
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Cancel</span>
                  </Button>
                )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export default QueueTokenList
