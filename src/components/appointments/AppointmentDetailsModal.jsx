import { Calendar, Clock, Stethoscope, Ticket } from 'lucide-react'
import { canModifyAppointment } from '../../utils/appointmentRules'
import { formatDisplayDate, formatTimeSlotLabel } from '../../utils/dateHelpers'
import { Button, Modal, StatusBadge } from '../common'

/**
 * Accessible modal displaying full details for a single appointment.
 */
function AppointmentDetailsModal({
  isOpen,
  onClose,
  appointment,
  doctor = null,
  department = null,
  token = null,
  onReschedule,
  onCancel,
}) {
  if (!appointment) return null

  const modifiable = canModifyAppointment(appointment)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Appointment Details"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {modifiable && (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  onClose?.()
                  onReschedule?.(appointment)
                }}
              >
                Reschedule
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  onClose?.()
                  onCancel?.(appointment)
                }}
              >
                Cancel Appointment
              </Button>
            </>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <span className="font-mono text-xs font-semibold text-text-muted">
            ID: {appointment.id}
          </span>
          <StatusBadge status={appointment.status} />
        </div>

        <div className="space-y-3 rounded-control border border-border bg-background p-4">
          <div className="flex items-start gap-2.5">
            <Stethoscope className="mt-0.5 h-4 w-4 text-primary shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold text-navy">
                {doctor ? doctor.name : appointment.doctorId}
              </p>
              <p className="text-xs text-text-muted">
                {department?.name ?? doctor?.specialty ?? 'Clinic Visit'}
                {doctor ? ` · $${doctor.consultationFee} consultation fee` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-text-primary">
            <Calendar className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
            <span>{formatDisplayDate(appointment.date)}</span>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-text-primary">
            <Clock className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
            <span className="font-mono">{formatTimeSlotLabel(appointment.time)}</span>
          </div>

          {token && (
            <div className="flex items-center gap-2.5 text-xs">
              <Ticket className="h-4 w-4 text-secondary shrink-0" aria-hidden="true" />
              <span>
                Queue Token:{' '}
                <strong className="font-mono text-navy">{token.tokenNumber}</strong> (
                {token.status.replace('_', ' ')})
              </span>
            </div>
          )}
        </div>

        {!modifiable && (
          <p className="text-xs text-text-muted">
            Appointments marked <strong>{appointment.status.replace('_', ' ')}</strong> are
            locked and cannot be cancelled or rescheduled.
          </p>
        )}
      </div>
    </Modal>
  )
}

export default AppointmentDetailsModal
