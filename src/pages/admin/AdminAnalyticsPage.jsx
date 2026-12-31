import { useMemo, useState } from 'react'
import { CalendarCheck, CheckCircle2, Clock, XCircle } from 'lucide-react'
import { useApp } from '../../context/useApp'
import useCurrentDate from '../../hooks/useCurrentDate'
import { computeClinicAnalytics } from '../../utils/analyticsRules'
import { DashboardCard, EmptyState, StatusBadge } from '../../components/common'
import {
  DailyTrendChart,
  DepartmentWorkloadChart,
  StatusDistributionChart,
  VisitTypeComparisonCard,
} from '../../components/admin/ClinicCharts'
import AppShell from '../../components/layout/AppShell'

const RANGE_OPTIONS = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
  { id: 'all', label: 'All Time' },
]

/**
 * Clinic Analytics page (`/admin/analytics`) powered by pure-React SVG/Tailwind charts.
 */
function AdminAnalyticsPage() {
  const { appointments, queueTokens, doctors, departments, patients } = useApp()
  const todayIso = useCurrentDate()
  const [range, setRange] = useState('all')

  const analytics = useMemo(
    () =>
      computeClinicAnalytics({
        appointments,
        queueTokens,
        doctors,
        departments,
        patients,
        todayIso,
        range,
      }),
    [appointments, queueTokens, doctors, departments, patients, todayIso, range]
  )

  return (
    <AppShell title="Clinic Analytics">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-5 shadow-card">
        <div>
          <h2 className="font-display text-lg font-bold text-navy">
            Live Appointment &amp; Queue Analytics
          </h2>
          <p className="mt-0.5 text-sm text-text-muted">
            Real-time metrics aggregated from clinic appointments, queue tokens, doctors,
            and departments.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Date range filter">
          {RANGE_OPTIONS.map((option) => {
            const active = range === option.id
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setRange(option.id)}
                className={`rounded-control px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-white'
                    : 'border border-border bg-background text-text-muted hover:text-navy'
                }`}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Visits in Range"
          value={analytics.summary.totalAppointments}
          icon={CalendarCheck}
          description={`${analytics.summary.todayAppointments} scheduled today`}
          color="primary"
        />
        <DashboardCard
          title="Completion Rate"
          value={`${analytics.summary.completionRate}%`}
          icon={CheckCircle2}
          description={`${analytics.summary.completedCount} completed`}
          color="success"
        />
        <DashboardCard
          title="Cancellation Rate"
          value={`${analytics.summary.cancellationRate}%`}
          icon={XCircle}
          description={`${analytics.summary.cancelledCount} cancelled`}
          color="error"
        />
        <DashboardCard
          title="Active Queue Today"
          value={analytics.summary.activeQueueCount}
          icon={Clock}
          description="Waiting, called, or in room"
          color="warning"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <DailyTrendChart dailyTrend={analytics.dailyTrend} />
        <VisitTypeComparisonCard visitTypeComparison={analytics.visitTypeComparison} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <StatusDistributionChart
          statusBreakdown={analytics.statusBreakdown}
          totalAppointments={analytics.summary.totalAppointments}
        />
        <DepartmentWorkloadChart departmentBreakdown={analytics.departmentBreakdown} />
      </div>

      <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
        <h3 className="font-display text-base font-bold text-navy">
          Doctor-Wise Workload Comparison
        </h3>

        {analytics.doctorWorkload.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="No doctor workload data"
            description="Add doctors to track booking utilization."
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-background/70 text-xs font-semibold uppercase tracking-wider text-text-muted">
                    <th className="px-4 py-3">Doctor</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Scheduled</th>
                    <th className="px-4 py-3">Walk-In</th>
                    <th className="px-4 py-3">Completed</th>
                    <th className="px-4 py-3">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {analytics.doctorWorkload.map((doc) => (
                    <tr key={doc.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-navy">{doc.name}</p>
                        <p className="text-xs text-text-muted">{doc.specialty}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          status={doc.available ? 'ACTIVE' : 'UNAVAILABLE'}
                          size="sm"
                        />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{doc.scheduledCount}</td>
                      <td className="px-4 py-3 font-mono text-xs">{doc.walkInCount}</td>
                      <td className="px-4 py-3 font-mono text-xs text-success font-semibold">
                        {doc.completedCount}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-navy">
                        {doc.totalAppointments}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 md:hidden">
              {analytics.doctorWorkload.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-control border border-border bg-background p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-navy text-sm">{doc.name}</p>
                      <p className="text-xs text-text-muted">{doc.specialty}</p>
                    </div>
                    <StatusBadge
                      status={doc.available ? 'ACTIVE' : 'UNAVAILABLE'}
                      size="sm"
                    />
                  </div>
                  <p className="font-mono text-xs text-text-muted">
                    Total: <strong className="text-navy">{doc.totalAppointments}</strong> ·
                    Scheduled: {doc.scheduledCount} · Walk-In: {doc.walkInCount} ·
                    Completed: {doc.completedCount}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </AppShell>
  )
}

export default AdminAnalyticsPage
