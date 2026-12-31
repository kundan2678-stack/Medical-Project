import { Award, Building2, CalendarCheck, DollarSign, Mail } from 'lucide-react'
import useCurrentDate from '../../hooks/useCurrentDate'
import { getSlotBreakdownForDoctor } from '../../utils/appointmentRules'
import { formatDisplayDate, formatTimeSlotLabel } from '../../utils/dateHelpers'
import { Button, Modal, StatusBadge } from '../common'

/**
 * Accessible modal displaying full doctor profile, department details, and today's open slots.
 */
function DoctorProfileModal({
  isOpen,
  onClose,
  doctor,
  department = null,
  schedules = [],
  appointments = [],
  onBook,
}) {
  const todayIso = useCurrentDate()

  if (!doctor) return null

  const isAvailable = Boolean(doctor.available)
  const todayBreakdown = getSlotBreakdownForDoctor({
    doctor,
    date: todayIso,
    schedules,
    appointments,
  })

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Doctor Profile"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            disabled={!isAvailable}
            onClick={() => {
              onClose?.()
              onBook?.(doctor)
            }}
          >
            {isAvailable ? 'Book Appointment' : 'Currently Unavailable'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <h3 className="font-display text-xl font-bold text-navy">{doctor.name}</h3>
            <p className="text-sm font-semibold text-secondary">{doctor.specialty}</p>
          </div>
          <StatusBadge status={isAvailable ? 'ACTIVE' : 'UNAVAILABLE'} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-control border border-border bg-background p-3">
            <p className="flex items-center gap-1.5 text-xs text-text-muted">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Department</span>
            </p>
            <p className="mt-1 font-semibold text-navy">
              {department?.name ?? doctor.specialty}
            </p>
            {department?.description && (
              <p className="mt-1 text-xs text-text-muted">{department.description}</p>
            )}
          </div>

          <div className="rounded-control border border-border bg-background p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-text-muted">
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                Experience
              </span>
              <span className="font-semibold text-navy">{doctor.experience} years</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-text-muted">
                <DollarSign className="h-3.5 w-3.5" aria-hidden="true" />
                Consultation Fee
              </span>
              <span className="font-mono font-semibold text-navy">
                ${doctor.consultationFee}
              </span>
            </div>
            {doctor.email && (
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-text-muted">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Email
                </span>
                <span className="truncate font-mono text-[11px] text-text-primary">
                  {doctor.email}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
            <CalendarCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Today&apos;s Open Slots ({formatDisplayDate(todayIso)})</span>
          </div>

          {!isAvailable ? (
            <p className="rounded-control border border-border bg-background px-3.5 py-2.5 text-xs text-text-muted">
              This doctor is currently marked unavailable and cannot accept new bookings.
            </p>
          ) : todayBreakdown.availableSlots.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {todayBreakdown.availableSlots.map((slot) => (
                <span
                  key={slot}
                  className="rounded-sm-token border border-primary/25 bg-primary/5 px-2.5 py-1 font-mono text-xs font-semibold text-primary"
                >
                  {formatTimeSlotLabel(slot)}
                </span>
              ))}
            </div>
          ) : (
            <p className="rounded-control border border-border bg-background px-3.5 py-2.5 text-xs text-text-muted">
              {todayBreakdown.reason ?? 'No remaining open slots today — check upcoming dates in Booking.'}
            </p>
          )}
        </div>
      </div>
    </Modal>
  )
}

export default DoctorProfileModal
