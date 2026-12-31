import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { useApp } from '../../context/useApp'
import { formatDisplayDate, formatTimeSlotLabel } from '../../utils/dateHelpers'
import { Button, Modal } from '../common'
import SlotPicker from './SlotPicker'

function RescheduleFormBody({ appointment, doctor, schedules, appointments, onClose, onRescheduled }) {
  const { rescheduleAppointment } = useApp()
  const [selectedDate, setSelectedDate] = useState(appointment.date)
  const [selectedTime, setSelectedTime] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleConfirm = async (event) => {
    event.preventDefault()
    if (submitting) return
    if (!selectedTime) {
      setError('Please select a new time slot.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const result = await rescheduleAppointment(appointment.id, {
        date: selectedDate,
        time: selectedTime,
      })

      if (!result.ok) {
        setError(result.error)
        return
      }
      onRescheduled?.(result.data)
      onClose?.()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleConfirm} className="space-y-5">
      <div className="rounded-control border border-border bg-background p-3.5 text-xs space-y-1">
        <p className="font-semibold text-navy">
          Current Visit: {doctor?.name ?? appointment.doctorId}
        </p>
        <p className="text-text-muted">
          Scheduled for {formatDisplayDate(appointment.date)} at{' '}
          <span className="font-mono">{formatTimeSlotLabel(appointment.time)}</span>
        </p>
        {appointment.tokenId && (
          <p className="text-warning font-medium">
            Rescheduling will cancel your current queue token and reset status to Booked.
          </p>
        )}
      </div>

      <SlotPicker
        doctor={doctor}
        schedules={schedules}
        appointments={appointments}
        selectedDate={selectedDate}
        selectedTime={selectedTime}
        onSelectDate={(nextDate) => {
          setSelectedDate(nextDate)
          setError('')
        }}
        onSelectTime={(nextTime) => {
          setSelectedTime(nextTime)
          setError('')
        }}
        excludeAppointmentId={appointment.id}
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-control border border-error/30 bg-error/10 px-3.5 py-2.5 text-xs font-medium text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
        <Button variant="outline" onClick={onClose}>
          Keep Current Slot
        </Button>
        <Button
          type="submit"
          variant="primary"
          loading={submitting}
          disabled={!selectedTime || submitting}
        >
          Save New Slot
        </Button>
      </div>
    </form>
  )
}

/**
 * Appointment reschedule modal excluding the appointment's own ID from slot occupancy.
 */
function RescheduleModal({
  isOpen,
  onClose,
  appointment,
  doctor = null,
  schedules = [],
  appointments = [],
  onRescheduled,
}) {
  if (!appointment || !doctor) return null

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Reschedule Appointment">
      <RescheduleFormBody
        key={`${appointment.id}-${appointment.updatedAt}`}
        appointment={appointment}
        doctor={doctor}
        schedules={schedules}
        appointments={appointments}
        onClose={onClose}
        onRescheduled={onRescheduled}
      />
    </Modal>
  )
}

export default RescheduleModal
