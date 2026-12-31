import { useId, useMemo } from 'react'
import { addDays, format, parseISO } from 'date-fns'
import { Calendar, Clock } from 'lucide-react'
import useCurrentDate from '../../hooks/useCurrentDate'
import { getSlotBreakdownForDoctor } from '../../utils/appointmentRules'
import {
  formatDisplayDate,
  formatTimeSlotLabel,
  getMaxBookingDateIso,
  MAX_BOOKING_DAYS,
} from '../../utils/dateHelpers'

/**
 * Shared date + live time-slot selector used by BookingModal and RescheduleModal.
 */
function SlotPicker({
  doctor,
  schedules = [],
  appointments = [],
  selectedDate,
  selectedTime,
  onSelectDate,
  onSelectTime,
  excludeAppointmentId = null,
}) {
  const dateInputId = useId()
  const todayIso = useCurrentDate()

  const dateBounds = useMemo(() => {
    const anchor = parseISO(todayIso)
    return {
      todayIso,
      tomorrowIso: format(addDays(anchor, 1), 'yyyy-MM-dd'),
      twoDaysIso: format(addDays(anchor, 2), 'yyyy-MM-dd'),
      maxIso: getMaxBookingDateIso(anchor, MAX_BOOKING_DAYS),
    }
  }, [todayIso])

  const breakdown = getSlotBreakdownForDoctor({
    doctor,
    date: selectedDate,
    schedules,
    appointments,
    excludeAppointmentId,
  })

  const quickDates = [
    { label: 'Today', value: dateBounds.todayIso },
    { label: 'Tomorrow', value: dateBounds.tomorrowIso },
    { label: formatDisplayDate(dateBounds.twoDaysIso).split(',')[0], value: dateBounds.twoDaysIso },
  ]

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={dateInputId}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy"
          >
            <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Select Date</span>
          </label>
          <span className="text-[11px] text-text-muted">Next 14 days available</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {quickDates.map((chip) => {
            const active = selectedDate === chip.value
            return (
              <button
                key={chip.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onSelectDate(chip.value)
                  onSelectTime('')
                }}
                className={`rounded-sm-token border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-background text-text-primary hover:border-primary/50'
                }`}
              >
                {chip.label}
              </button>
            )
          })}
        </div>

        <input
          id={dateInputId}
          type="date"
          min={dateBounds.todayIso}
          max={dateBounds.maxIso}
          value={selectedDate}
          onChange={(e) => {
            if (!e.target.value) return
            onSelectDate(e.target.value)
            onSelectTime('')
          }}
          className="w-full rounded-control border border-border bg-surface px-3.5 py-2 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
        />
      </div>

      <div className="space-y-2">
        <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy">
          <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Select Time Slot</span>
        </p>

        {breakdown.slots.length === 0 ? (
          <p className="rounded-control border border-dashed border-border bg-background px-4 py-3 text-xs text-text-muted">
            {breakdown.reason ?? 'No clinic slots available on this date.'}
          </p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {breakdown.slots.map((slot) => {
                const isSelected = selectedTime === slot.time && slot.isAvailable
                return (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.isAvailable}
                    aria-pressed={isSelected}
                    onClick={() => onSelectTime(slot.time)}
                    title={
                      slot.status === 'booked'
                        ? 'Already booked'
                        : slot.status === 'past'
                          ? 'Time slot has passed'
                          : 'Available slot'
                    }
                    className={`rounded-control border px-2.5 py-2 text-center font-mono text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'border-primary bg-primary text-white cursor-pointer'
                        : slot.isAvailable
                          ? 'border-border bg-surface text-navy hover:border-primary hover:bg-primary/5 cursor-pointer'
                          : 'border-border/70 bg-background text-text-muted/60 line-through cursor-not-allowed'
                    }`}
                  >
                    <span>{formatTimeSlotLabel(slot.time)}</span>
                    {!slot.isAvailable && (
                      <span className="mt-0.5 block font-sans text-[10px] font-medium no-underline">
                        {slot.status === 'booked' ? 'Booked' : 'Past'}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
            {breakdown.availableSlots.length === 0 && (
              <p className="text-xs text-text-muted">
                All slots on {formatDisplayDate(selectedDate)} are booked or past. Please
                pick another date.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default SlotPicker
