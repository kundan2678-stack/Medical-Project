import { BarChart3, Building2, CalendarCheck, PieChart } from 'lucide-react'
import { EmptyState } from '../common'

/**
 * Stacked + itemized status breakdown rendered cleanly with Tailwind CSS.
 */
export function StatusDistributionChart({ statusBreakdown = [], totalAppointments = 0 }) {
  return (
    <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PieChart className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-navy">
            Appointment Status Distribution
          </h3>
        </div>
        <span className="font-mono text-xs font-semibold text-text-muted">
          {totalAppointments} total
        </span>
      </div>

      {totalAppointments === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No appointments in selected range"
          description="Try switching the date range filter or adding clinic appointments."
        />
      ) : (
        <div className="space-y-4">
          <div
            className="flex h-3.5 w-full overflow-hidden rounded-full bg-background"
            role="img"
            aria-label={`Appointment status breakdown across ${totalAppointments} visits`}
          >
            {statusBreakdown.map((item) => {
              if (!item.count) return null
              const widthPct = (item.count / totalAppointments) * 100
              return (
                <div
                  key={item.status}
                  style={{ width: `${widthPct}%` }}
                  className={item.barClass}
                  title={`${item.label}: ${item.count} (${item.percentage}%)`}
                />
              )
            })}
          </div>

          <ul className="space-y-2.5">
            {statusBreakdown.map((item) => (
              <li key={item.status} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-medium text-text-primary">
                    <span className={`h-2.5 w-2.5 rounded-full ${item.barClass}`} />
                    <span>{item.label}</span>
                  </span>
                  <span className="font-mono text-navy font-semibold">
                    {item.count} ({item.percentage}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-background">
                  <div
                    style={{ width: `${item.percentage}%` }}
                    className={`h-full rounded-full ${item.barClass}`}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

/**
 * Horizontal department workload bar chart.
 */
export function DepartmentWorkloadChart({ departmentBreakdown = [] }) {
  const maxAppointments = Math.max(
    1,
    ...departmentBreakdown.map((dept) => dept.appointmentCount)
  )

  return (
    <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-secondary" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-navy">
            Department Share &amp; Doctors
          </h3>
        </div>
        <span className="text-xs text-text-muted">
          {departmentBreakdown.length} departments
        </span>
      </div>

      {departmentBreakdown.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No departments configured"
          description="Create a clinic department to track workload."
        />
      ) : (
        <ul className="space-y-3">
          {departmentBreakdown.map((dept) => {
            const barWidth = Math.round((dept.appointmentCount / maxAppointments) * 100)
            return (
              <li key={dept.id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-navy">
                    {dept.name}
                    {!dept.isActive && (
                      <span className="ml-1.5 rounded-sm-token bg-background px-1.5 py-0.5 text-[10px] text-text-muted">
                        Inactive
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-text-muted">
                    {dept.appointmentCount} visit(s) · {dept.doctorCount} doctor(s)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-background">
                  <div
                    style={{ width: `${barWidth}%` }}
                    className="h-full rounded-full bg-secondary transition-all duration-300"
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/**
 * Pure-SVG responsive 7-day appointment trend bar chart (no external chart library).
 */
export function DailyTrendChart({ dailyTrend = [] }) {
  const maxTotal = Math.max(1, ...dailyTrend.map((day) => day.total))
  const chartHeight = 140
  const barWidth = 28
  const gap = 36
  const startX = 26
  const svgWidth = startX * 2 + dailyTrend.length * (barWidth + gap) - gap

  return (
    <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-navy">
            7-Day Appointment Trend
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
            Total Visits
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-success" />
            Completed
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${chartHeight + 48}`}
          className="h-52 w-full min-w-[360px]"
          role="img"
          aria-label="7-day clinic appointment trend bar chart"
        >
          {/* Baseline */}
          <line
            x1="12"
            y1={chartHeight + 16}
            x2={svgWidth - 12}
            y2={chartHeight + 16}
            stroke="#E2E8F0"
            strokeWidth="1"
          />

          {dailyTrend.map((day, index) => {
            const x = startX + index * (barWidth + gap)
            const totalHeight = Math.round((day.total / maxTotal) * chartHeight)
            const completedHeight = Math.round((day.completed / maxTotal) * chartHeight)
            const totalY = chartHeight + 16 - totalHeight
            const completedY = chartHeight + 16 - completedHeight

            return (
              <g key={day.date}>
                <title>
                  {`${day.label}: ${day.total} total (${day.completed} completed, ${day.walkIn} walk-in)`}
                </title>
                <rect
                  x={x}
                  y={totalY}
                  width={barWidth}
                  height={Math.max(totalHeight, day.total > 0 ? 4 : 0)}
                  rx="6"
                  fill="#2563EB"
                  opacity="0.25"
                />
                <rect
                  x={x + 4}
                  y={completedY}
                  width={barWidth - 8}
                  height={Math.max(completedHeight, day.completed > 0 ? 4 : 0)}
                  rx="4"
                  fill="#22C55E"
                />
                <text
                  x={x + barWidth / 2}
                  y={Math.max(12, totalY - 5)}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="#0F172A"
                >
                  {day.total}
                </text>
                <text
                  x={x + barWidth / 2}
                  y={chartHeight + 34}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#64748B"
                >
                  {day.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </section>
  )
}

/**
 * Scheduled vs Walk-In comparison split card.
 */
export function VisitTypeComparisonCard({ visitTypeComparison }) {
  const {
    scheduledCount = 0,
    walkInCount = 0,
    scheduledPct = 0,
    walkInPct = 0,
    completedScheduled = 0,
    completedWalkIn = 0,
  } = visitTypeComparison ?? {}

  const total = scheduledCount + walkInCount

  return (
    <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-bold text-navy">
          Scheduled vs. Walk-In Visits
        </h3>
        <span className="font-mono text-xs font-semibold text-text-muted">
          {total} total
        </span>
      </div>

      {total === 0 ? (
        <p className="text-xs text-text-muted">
          No scheduled or walk-in visits recorded in this date range.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="flex h-4 w-full overflow-hidden rounded-full bg-background">
            {scheduledPct > 0 && (
              <div
                style={{ width: `${scheduledPct}%` }}
                className="bg-primary"
                title={`Scheduled: ${scheduledCount} (${scheduledPct}%)`}
              />
            )}
            {walkInPct > 0 && (
              <div
                style={{ width: `${walkInPct}%` }}
                className="bg-secondary"
                title={`Walk-In: ${walkInCount} (${walkInPct}%)`}
              />
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-control border border-border bg-background p-3.5">
              <p className="flex items-center gap-2 text-xs font-semibold text-navy">
                <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                Scheduled Bookings
              </p>
              <p className="mt-1 font-display text-xl font-bold text-navy">
                {scheduledCount}{' '}
                <span className="font-mono text-xs font-normal text-text-muted">
                  ({scheduledPct}%)
                </span>
              </p>
              <p className="mt-0.5 text-xs text-text-muted">
                {completedScheduled} completed
              </p>
            </div>

            <div className="rounded-control border border-border bg-background p-3.5">
              <p className="flex items-center gap-2 text-xs font-semibold text-navy">
                <span className="h-2.5 w-2.5 rounded-full bg-secondary" />
                Walk-In Visits
              </p>
              <p className="mt-1 font-display text-xl font-bold text-navy">
                {walkInCount}{' '}
                <span className="font-mono text-xs font-normal text-text-muted">
                  ({walkInPct}%)
                </span>
              </p>
              <p className="mt-0.5 text-xs text-text-muted">
                {completedWalkIn} completed
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
