const STATUS_CONFIG = {
  BOOKED: {
    label: 'Booked',
    pill: 'bg-info/10 text-info border-info/20',
    dot: 'bg-info',
  },
  WAITING: {
    label: 'Waiting',
    pill: 'bg-warning/10 text-warning border-warning/25',
    dot: 'bg-warning',
  },
  CALLED: {
    label: 'Called',
    pill: 'bg-accent/10 text-accent border-accent/25',
    dot: 'bg-accent',
  },
  IN_CONSULTATION: {
    label: 'In Consultation',
    pill: 'bg-secondary/10 text-secondary border-secondary/25',
    dot: 'bg-secondary',
  },
  COMPLETED: {
    label: 'Completed',
    pill: 'bg-success/10 text-success border-success/25',
    dot: 'bg-success',
  },
  CANCELLED: {
    label: 'Cancelled',
    pill: 'bg-error/10 text-error border-error/20',
    dot: 'bg-error',
  },
  ACTIVE: {
    label: 'Active',
    pill: 'bg-success/10 text-success border-success/25',
    dot: 'bg-success',
  },
  INACTIVE: {
    label: 'Inactive',
    pill: 'bg-text-muted/10 text-text-muted border-border',
    dot: 'bg-text-muted',
  },
  UNAVAILABLE: {
    label: 'Unavailable',
    pill: 'bg-text-muted/10 text-text-muted border-border',
    dot: 'bg-text-muted',
  },
}

const SIZE_CLASSES = {
  sm: 'px-2 py-0.5 text-[11px] gap-1.5',
  md: 'px-2.5 py-1 text-xs gap-1.5',
}

/**
 * Semantic pill badge for appointment, queue, and availability statuses.
 */
function StatusBadge({ status, size = 'md' }) {
  const normalized = typeof status === 'string' ? status.toUpperCase() : ''
  const config = STATUS_CONFIG[normalized] ?? {
    label: status || 'Unknown',
    pill: 'bg-background text-text-muted border-border',
    dot: 'bg-text-muted',
  }
  const sizeClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.md

  return (
    <span
      className={`inline-flex items-center rounded-sm-token border font-semibold ${config.pill} ${sizeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  )
}

export default StatusBadge
