import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { useApp } from '../../context/useApp'
import { formatDisplayDate, formatTimeSlotLabel } from '../../utils/dateHelpers'
import { Button, Modal } from '../common'

function CancelAppointmentBody({ appointment, doctor, onClose, onCancelled }) {
  const { cancelAppointment } = useApp()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleConfirm = async () => {
    setSubmitting(true)
    setError('')
    try {
      const result = await cancelAppointment(appointment.id)

      if (!result.ok) {
        setError(result.error)
        return
      }
      onCancelled?.(result.data)
      onClose?.()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <p className="leading-relaxed text-text-muted">
          Are you sure you want to cancel your visit with{' '}
          <strong className="text-navy">{doctor?.name ?? appointment.doctorId}</strong> on{' '}
          <strong className="text-navy">{formatDisplayDate(appointment.date)}</strong> at{' '}
          <strong className="font-mono text-navy">
            {formatTimeSlotLabel(appointment.time)}
          </strong>
          ?
        </p>

        {appointment.tokenId && (
          <p className="rounded-control border border-warning/30 bg-warning/10 px-3 py-2 text-xs font-medium text-navy">
            This appointment already has an active queue token. Cancelling will also mark
            that queue token as Cancelled.
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-control border border-error/30 bg-error/10 px-3 py-2 text-xs font-medium text-error"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
        <Button variant="outline" onClick={onClose}>
          Keep Appointment
        </Button>
        <Button variant="danger" loading={submitting} onClick={handleConfirm}>
          Confirm Cancellation
        </Button>
      </div>
    </div>
  )
}

/**
 * Shared confirmation modal for cancelling an appointment (and syncing any linked QueueToken).
 * Unmounts its inner body when closed so errors never persist across open sessions.
 */
function CancelAppointmentModal({
  isOpen,
  onClose,
  appointment,
  doctor = null,
  onCancelled,
}) {
  return (
    <Modal isOpen={isOpen && Boolean(appointment)} onClose={onClose} title="Cancel Appointment?">
      {isOpen && appointment ? (
        <CancelAppointmentBody
          key={appointment.id}
          appointment={appointment}
          doctor={doctor}
          onClose={onClose}
          onCancelled={onCancelled}
        />
      ) : null}
    </Modal>
  )
}

export default CancelAppointmentModal
