import { Calendar, Clock, Phone, Stethoscope, Ticket, UserRound } from 'lucide-react'
import { formatDisplayDate, formatTimeSlotLabel } from '../../utils/dateHelpers'
import { Button, Modal, StatusBadge } from '../common'

/**
 * Staff-facing modal displaying patient and appointment details for Doctors and Receptionists.
 */
function DoctorAppointmentDetailsModal({
  isOpen,
  onClose,
  appointment,
  patient = null,
  doctor = null,
  token = null,
}) {
  if (!appointment) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Appointment & Patient Details"
      footer={
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-text-muted">
              {appointment.id}
            </span>
            {appointment.isWalkIn && (
              <span className="rounded-sm-token bg-secondary/10 px-2 py-0.5 text-[10px] font-semibold text-secondary">
                Walk-In
              </span>
            )}
          </div>
          <StatusBadge status={appointment.status} />
        </div>

        <div className="rounded-control border border-border bg-background p-4 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <UserRound className="mt-0.5 h-4 w-4 text-primary shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold text-navy">
                {patient ? patient.name : appointment.patientId}
              </p>
              {patient && (
                <p className="text-xs text-text-muted">
                  {patient.age} yrs · {patient.gender}
                </p>
              )}
            </div>
          </div>

          {patient?.phone && (
            <div className="flex items-center gap-2.5 text-xs text-text-primary">
              <Phone className="h-3.5 w-3.5 text-text-muted shrink-0" aria-hidden="true" />
              <span className="font-mono">{patient.phone}</span>
            </div>
          )}

          {doctor && (
            <div className="flex items-center gap-2.5 text-xs text-text-primary">
              <Stethoscope className="h-3.5 w-3.5 text-secondary shrink-0" aria-hidden="true" />
              <span>
                {doctor.name} ({doctor.specialty})
              </span>
            </div>
          )}

          <div className="flex items-center gap-2.5 text-xs text-text-primary">
            <Calendar className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
            <span>{formatDisplayDate(appointment.date)}</span>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-text-primary">
            <Clock className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
            <span className="font-mono">{formatTimeSlotLabel(appointment.time)}</span>
          </div>

          {token && (
            <div className="flex items-center gap-2.5 text-xs text-text-primary">
              <Ticket className="h-3.5 w-3.5 text-secondary shrink-0" aria-hidden="true" />
              <span>
                Queue Token:{' '}
                <strong className="font-mono text-navy">{token.tokenNumber}</strong> (
                {token.status.replace('_', ' ')})
              </span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}

export default DoctorAppointmentDetailsModal
