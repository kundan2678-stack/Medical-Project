const COLOR_STYLES = {
  primary: 'bg-primary/10 text-primary',
  secondary: 'bg-secondary/10 text-secondary',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  error: 'bg-error/10 text-error',
  info: 'bg-info/10 text-info',
}

/**
 * Metric summary card for role dashboards.
 */
function DashboardCard({
  title,
  value,
  icon: Icon,
  trend = '',
  description = '',
  color = 'primary',
}) {
  const iconStyle = COLOR_STYLES[color] ?? COLOR_STYLES.primary

  return (
    <div className="rounded-card border border-border bg-surface p-5 shadow-card transition-shadow duration-150 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-text-muted">{title}</p>
          <p className="mt-2 font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-control ${iconStyle}`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>

      {(trend || description) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          {trend && (
            <span className="rounded-sm-token bg-background px-2 py-0.5 font-semibold text-navy">
              {trend}
            </span>
          )}
          {description && <span className="text-text-muted">{description}</span>}
        </div>
      )}
    </div>
  )
}

export default DashboardCard
