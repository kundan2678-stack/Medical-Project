import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Building2,
  CalendarCheck,
  Stethoscope,
  Users,
} from 'lucide-react'
import { useApp } from '../../context/useApp'
import useCurrentDate from '../../hooks/useCurrentDate'
import { computeClinicAnalytics } from '../../utils/analyticsRules'
import { DashboardCard, EmptyState, StatusBadge } from '../../components/common'
import {
  DepartmentWorkloadChart,
  StatusDistributionChart,
} from '../../components/admin/ClinicCharts'
import AppShell from '../../components/layout/AppShell'

/**
 * Upgraded Administrator Dashboard using `useCurrentDate()` with live KPIs,
 * status distribution & department charts, and quick links to Admin pages.
 */
function AdminDashboard() {
  const {
    currentUser,
    patients,
    doctors,
    appointments,
    departments,
    queueTokens,
  } = useApp()
  const todayIso = useCurrentDate()

  const analytics = useMemo(
    () =>
      computeClinicAnalytics({
        appointments,
        queueTokens,
        doctors,
        departments,
        patients,
        todayIso,
        range: 'all',
      }),
    [appointments, queueTokens, doctors, departments, patients, todayIso]
  )

  return (
    <AppShell title="Administrator Dashboard">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-5 shadow-card">
        <div>
          <h2 className="font-display text-lg font-bold text-navy">
            Clinic Operations · {currentUser?.name ?? 'Administrator'}
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            Monitor clinic capacity, manage doctors &amp; departments, and inspect live
            appointment analytics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/doctors"
            className="inline-flex items-center gap-2 rounded-control border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-background"
          >
            <Stethoscope className="h-4 w-4" aria-hidden="true" />
            <span>Manage Doctors</span>
          </Link>
          <Link
            to="/admin/departments"
            className="inline-flex items-center gap-2 rounded-control border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-background"
          >
            <Building2 className="h-4 w-4" aria-hidden="true" />
            <span>Departments</span>
          </Link>
          <Link
            to="/admin/staff"
            className="inline-flex items-center gap-2 rounded-control border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-background"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>Staff Accounts</span>
          </Link>
          <Link
            to="/admin/analytics"
            className="inline-flex items-center gap-2 rounded-control bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary/90"
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            <span>Clinic Analytics</span>
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Total Patients"
          value={analytics.summary.totalPatients}
          icon={Users}
          description="Registered & walk-in"
          color="primary"
        />
        <DashboardCard
          title="Total Doctors"
          value={analytics.summary.totalDoctors}
          icon={Stethoscope}
          description={`${analytics.summary.activeDepartments} active departments`}
          color="secondary"
        />
        <DashboardCard
          title="Active Doctors"
          value={analytics.summary.activeDoctors}
          icon={Activity}
          description="Available for bookings"
          color="success"
        />
        <DashboardCard
          title="Total Appointments"
          value={analytics.summary.totalAppointments}
          icon={CalendarCheck}
          trend={`${analytics.summary.todayAppointments} today`}
          description={`${analytics.summary.completionRate}% completed`}
          color="info"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <StatusDistributionChart
          statusBreakdown={analytics.statusBreakdown}
          totalAppointments={analytics.summary.totalAppointments}
        />
        <DepartmentWorkloadChart departmentBreakdown={analytics.departmentBreakdown} />
      </div>

      <section className="rounded-card border border-border bg-surface p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-navy">
            Clinic Departments
          </h3>
          <Link
            to="/admin/departments"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Manage Departments
          </Link>
        </div>

        {departments.length > 0 ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((dept) => {
              const deptStats = analytics.departmentBreakdown.find(
                (item) => item.id === dept.id
              )
              return (
                <div
                  key={dept.id}
                  className="rounded-card border border-border bg-background p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-bold text-navy">
                      {dept.name}
                    </p>
                    <StatusBadge
                      status={dept.isActive ? 'ACTIVE' : 'INACTIVE'}
                      size="sm"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-text-muted">{dept.description}</p>
                  <p className="mt-2.5 font-mono text-[11px] font-semibold text-navy">
                    {deptStats?.doctorCount ?? 0} doctor(s) ·{' '}
                    {deptStats?.appointmentCount ?? 0} visit(s)
                  </p>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="mt-4">
            <EmptyState
              icon={Building2}
              title="No departments configured"
              description="Add a clinic department under Departments."
            />
          </div>
        )}
      </section>
    </AppShell>
  )
}

export default AdminDashboard
