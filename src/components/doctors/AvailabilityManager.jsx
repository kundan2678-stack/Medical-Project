import { useId, useMemo, useState } from 'react'
import { parseISO } from 'date-fns'
import { AlertTriangle, CalendarOff, CheckCircle2, Clock, Power } from 'lucide-react'
import { useApp } from '../../context/useApp'
import useCurrentDate from '../../hooks/useCurrentDate'
import {
  DEFAULT_CLINIC_SLOTS,
  formatDisplayDate,
  formatTimeSlotLabel,
  getMaxBookingDateIso,
  MAX_BOOKING_DAYS,
} from '../../utils/dateHelpers'
import { Button, StatusBadge } from '../common'

function DateScheduleEditor({
  doctorId,
  selectedDate,
  existingSchedule,
  onSaveResult,
}) {
  const { saveDoctorSchedule } = useApp()

  const initialSlots = useMemo(() => {
    if (existingSchedule && Array.isArray(existingSchedule.availableSlots)) {
      return [...existingSchedule.availableSlots]
    }
    return [...DEFAULT_CLINIC_SLOTS]
  }, [existingSchedule])

  const [draftSlots, setDraftSlots] = useState(initialSlots)
  const [saving, setSaving] = useState(false)

  const allSlotOptions = useMemo(() => {
    const merged = new Set([...DEFAULT_CLINIC_SLOTS, ...initialSlots])
    return Array.from(merged).sort()
  }, [initialSlots])

  const toggleSlot = (slot) => {
    setDraftSlots((prev) =>
      prev.includes(slot) ? prev.filter((item) => item !== slot) : [...prev, slot].sort()
    )
  }

  const handleSave = async (slotsToSave) => {
    setSaving(true)
    try {
      const result = await saveDoctorSchedule({
        doctorId,
        date: selectedDate,
        availableSlots: slotsToSave,
      })
      onSaveResult?.(result)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-text-muted">
          {existingSchedule
            ? existingSchedule.availableSlots.length === 0
              ? `Currently marked CLOSED for ${formatDisplayDate(selectedDate)}.`
              : `Custom schedule saved (${existingSchedule.availableSlots.length} open slots).`
            : 'Using standard clinic hours (save below to customize or close this date).'}
        </p>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDraftSlots([...DEFAULT_CLINIC_SLOTS])}
          >
            Select Standard Hours
          </Button>
          <Button
            variant="danger"
            size="sm"
            loading={saving}
            onClick={() => {
              setDraftSlots([])
              handleSave([])
            }}
          >
            <CalendarOff className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mark Date Closed (Leave)</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
        {allSlotOptions.map((slot) => {
          const selected = draftSlots.includes(slot)
          return (
            <button
              key={slot}
              type="button"
              aria-pressed={selected}
              onClick={() => toggleSlot(slot)}
              className={`rounded-control border px-2.5 py-2 text-center font-mono text-xs font-semibold transition-colors cursor-pointer ${
                selected
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-background text-text-muted hover:border-primary/40 hover:text-navy'
              }`}
            >
              {formatTimeSlotLabel(slot)}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <span className="text-xs text-text-muted">
          {draftSlots.length} slot(s) selected for {formatDisplayDate(selectedDate)}
        </span>
        <Button
          variant="primary"
          size="sm"
          loading={saving}
          onClick={() => handleSave(draftSlots)}
        >
          Save Date Schedule
        </Button>
      </div>
    </div>
  )
}

/**
 * Doctor profile availability toggle + per-date DoctorSchedule slot/leave editor
 * with non-destructive warnings listing any affected active appointments.
 */
function AvailabilityManager({ doctor }) {
  const {
    schedules,
    patients,
    updateDoctorAvailability,
  } = useApp()
  const todayIso = useCurrentDate()
  const dateInputId = useId()

  const [selectedDate, setSelectedDate] = useState(() => todayIso)
  const [feedback, setFeedback] = useState(null)
  const [toggling, setToggling] = useState(false)

  const maxIso = useMemo(
    () => getMaxBookingDateIso(parseISO(todayIso), MAX_BOOKING_DAYS),
    [todayIso]
  )

  const patientsById = useMemo(
    () => new Map(patients.map((p) => [p.id, p])),
    [patients]
  )

  const existingSchedule = useMemo(
    () =>
      schedules.find(
        (entry) => entry.doctorId === doctor.id && entry.date === selectedDate
      ) ?? null,
    [schedules, doctor.id, selectedDate]
  )

  const handleToggleProfileAvailability = async () => {
    setToggling(true)
    try {
      const result = await updateDoctorAvailability(doctor.id, !doctor.available)
      if (!result.ok) {
        setFeedback({ type: 'error', message: result.error, affected: [] })
        return
      }
      setFeedback({
        type: result.warning ? 'warning' : 'success',
        message:
          result.warning ??
          `${doctor.name} is now marked ${result.data.available ? 'Available' : 'Unavailable'}.`,
        affected: result.affectedAppointments ?? [],
      })
    } finally {
      setToggling(false)
    }
  }

  const handleScheduleSaveResult = (result) => {
    if (!result.ok) {
      setFeedback({ type: 'error', message: result.error, affected: [] })
      return
    }
    setFeedback({
      type: result.warning ? 'warning' : 'success',
      message:
        result.warning ??
        (result.data.availableSlots.length === 0
          ? `Marked ${formatDisplayDate(result.data.date)} as closed (leave).`
          : `Saved ${result.data.availableSlots.length} open slot(s) for ${formatDisplayDate(result.data.date)}.`),
      affected: result.affectedAppointments ?? [],
    })
  }

  return (
    <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h3 className="font-display text-base font-bold text-navy">
            Availability &amp; Date Schedule Manager
          </h3>
          <p className="mt-0.5 text-xs text-text-muted">
            Toggle your overall booking status or customize open slots / leave dates.
            Existing active appointments are never silently cancelled.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <StatusBadge status={doctor.available ? 'ACTIVE' : 'UNAVAILABLE'} />
          <Button
            variant={doctor.available ? 'outline' : 'secondary'}
            size="sm"
            loading={toggling}
            onClick={handleToggleProfileAvailability}
          >
            <Power className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {doctor.available ? 'Set Unavailable' : 'Set Available'}
            </span>
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-card border px-4 py-3 text-xs space-y-2 ${
            feedback.type === 'error'
              ? 'border-error/30 bg-error/10 text-error'
              : feedback.type === 'warning'
                ? 'border-warning/35 bg-warning/10 text-navy'
                : 'border-success/30 bg-success/10 text-navy'
          }`}
        >
          <div className="flex items-start gap-2 font-medium">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            ) : (
              <AlertTriangle
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  feedback.type === 'error' ? 'text-error' : 'text-warning'
                }`}
                aria-hidden="true"
              />
            )}
            <span>{feedback.message}</span>
          </div>

          {feedback.affected.length > 0 && (
            <ul className="ml-6 list-disc space-y-1 text-text-primary">
              {feedback.affected.map((appt) => {
                const patient = patientsById.get(appt.patientId)
                return (
                  <li key={appt.id}>
                    <strong>{patient ? patient.name : appt.patientId}</strong> —{' '}
                    {formatDisplayDate(appt.date)} at{' '}
                    <span className="font-mono">{formatTimeSlotLabel(appt.time)}</span> (
                    {appt.status.replace('_', ' ')})
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor={dateInputId}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy"
          >
            <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Edit Schedule for Date</span>
          </label>
          <input
            id={dateInputId}
            type="date"
            min={todayIso}
            max={maxIso}
            value={selectedDate}
            onChange={(e) => {
              if (!e.target.value) return
              setSelectedDate(e.target.value)
              setFeedback(null)
            }}
            className="rounded-control border border-border bg-surface px-3 py-1.5 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
          />
        </div>

        <DateScheduleEditor
          key={`${doctor.id}-${selectedDate}-${existingSchedule?.availableSlots.join(',') ?? 'default'}`}
          doctorId={doctor.id}
          selectedDate={selectedDate}
          existingSchedule={existingSchedule}
          onSaveResult={handleScheduleSaveResult}
        />
      </div>
    </section>
  )
}

export default AvailabilityManager
