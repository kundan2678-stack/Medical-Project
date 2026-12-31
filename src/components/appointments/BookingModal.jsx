import { useState } from 'react'
import { AlertCircle, Stethoscope } from 'lucide-react'
import { useApp } from '../../context/useApp'
import { formatDisplayDate, formatTimeSlotLabel, getTodayIso } from '../../utils/dateHelpers'
import { Button, Modal } from '../common'
import SlotPicker from './SlotPicker'

function BookingFormBody({ doctor, departmentName, schedules, appointments, onClose, onBooked }) {
  const { bookAppointment } = useApp()
  const [selectedDate, setSelectedDate] = useState(() => getTodayIso())
  const [selectedTime, setSelectedTime] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleConfirm = async (event) => {
    event.preventDefault()
    if (submitting) return
    if (!selectedTime) {
      setError('Please select an open time slot before confirming.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const result = await bookAppointment({
        doctorId: doctor.id,
        date: selectedDate,
        time: selectedTime,
      })

      if (!result.ok) {
        setError(result.error)
        return
      }
      onBooked?.(result.data)
      onClose?.()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleConfirm} className="space-y-5">
      <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-background p-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-primary/10 text-primary">
            <Stethoscope className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-navy">{doctor.name}</p>
            <p className="truncate text-xs text-text-muted">
              {departmentName || doctor.specialty}
            </p>
          </div>
        </div>
        <span className="font-mono text-sm font-bold text-navy">
          ${doctor.consultationFee}
        </span>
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
      />

      {selectedTime && (
        <div className="rounded-control border border-primary/25 bg-primary/5 px-3.5 py-2.5 text-xs text-navy">
          Booking summary: <strong>{doctor.name}</strong> on{' '}
          <strong>{formatDisplayDate(selectedDate)}</strong> at{' '}
          <strong className="font-mono">{formatTimeSlotLabel(selectedTime)}</strong>.
        </div>
      )}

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
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          loading={submitting}
          disabled={!doctor.available || !selectedTime || submitting}
        >
          Confirm Booking
        </Button>
      </div>
    </form>
  )
}

/**
 * Appointment booking modal with live date/slot picker and duplicate conflict checks.
 */
function BookingModal({
  isOpen,
  onClose,
  doctor,
  departmentName = '',
  schedules = [],
  appointments = [],
  onBooked,
}) {
  if (!doctor) return null

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Book Appointment">
      <BookingFormBody
        key={doctor.id}
        doctor={doctor}
        departmentName={departmentName}
        schedules={schedules}
        appointments={appointments}
        onClose={onClose}
        onBooked={onBooked}
      />
    </Modal>
  )
}

export default BookingModal
