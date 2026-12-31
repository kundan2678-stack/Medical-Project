import { Award, Building2, CalendarCheck, DollarSign } from 'lucide-react'
import { Button, StatusBadge } from '../common'

function getInitials(name = '') {
  const cleaned = name.replace(/^Dr\.\s*/i, '').trim()
  if (!cleaned) return 'DR'
  return cleaned
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

/**
 * Reusable doctor directory card with profile view and booking triggers.
 */
function DoctorCard({
  doctor,
  departmentName = '',
  openSlotsToday = 0,
  onView,
  onBook,
}) {
  const isAvailable = Boolean(doctor?.available)

  return (
    <article className="flex flex-col justify-between rounded-card border border-border bg-surface p-5 shadow-card transition-shadow hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-control bg-primary/10 font-display text-sm font-bold text-primary">
              {getInitials(doctor.name)}
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-display text-base font-bold text-navy">
                {doctor.name}
              </h3>
              <p className="truncate text-xs font-semibold text-secondary">
                {doctor.specialty}
              </p>
            </div>
          </div>

          <StatusBadge status={isAvailable ? 'ACTIVE' : 'UNAVAILABLE'} size="sm" />
        </div>

        <dl className="mt-4 space-y-2 border-t border-border pt-4 text-xs text-text-muted">
          {departmentName && (
            <div className="flex items-center justify-between gap-2">
              <dt className="inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
                <span>Department</span>
              </dt>
              <dd className="font-medium text-text-primary">{departmentName}</dd>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
              <span>Experience</span>
            </dt>
            <dd className="font-medium text-text-primary">{doctor.experience} years</dd>
          </div>

          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5">
              <DollarSign className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
              <span>Consultation Fee</span>
            </dt>
            <dd className="font-mono font-semibold text-navy">
              ${doctor.consultationFee}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5">
              <CalendarCheck className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
              <span>Today</span>
            </dt>
            <dd
              className={`font-medium ${
                isAvailable && openSlotsToday > 0 ? 'text-success' : 'text-text-muted'
              }`}
            >
              {!isAvailable
                ? 'Not accepting bookings'
                : openSlotsToday > 0
                  ? `${openSlotsToday} open slot${openSlotsToday === 1 ? '' : 's'}`
                  : 'No open slots left today'}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onView?.(doctor)}
          className="flex-1"
        >
          View Profile
        </Button>
        <Button
          variant="primary"
          size="sm"
          disabled={!isAvailable}
          onClick={() => onBook?.(doctor)}
          className="flex-1"
        >
          {isAvailable ? 'Book Appointment' : 'Unavailable'}
        </Button>
      </div>
    </article>
  )
}

export default DoctorCard
