import { Activity, Building2, CalendarCheck, Stethoscope, Users } from 'lucide-react'
import { useApp } from '../../context/useApp'
import { DashboardCard, EmptyState, StatusBadge } from '../../components/common'
import AppShell from '../../components/layout/AppShell'

/**
 * Starter Administrator Dashboard summarizing clinic totals and departments.
 */
function AdminDashboard() {
  const { currentUser, patients, doctors, appointments, departments } = useApp()

  const activeDoctorsCount = doctors.filter((doc) => doc.available).length

  return (
    <AppShell title="Administrator Dashboard">
      <section className="rounded-card border border-border bg-surface p-5 shadow-card">
        <h2 className="font-display text-lg font-bold text-navy">
          Clinic Operations · {currentUser?.name ?? 'Administrator'}
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          High-level overview of registered demo patients, doctors, departments, and bookings.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Total Patients"
          value={patients.length}
          icon={Users}
          description="Fictional patient records"
          color="primary"
        />
        <DashboardCard
          title="Total Doctors"
          value={doctors.length}
          icon={Stethoscope}
          description="Across clinic departments"
          color="secondary"
        />
        <DashboardCard
          title="Active Doctors"
          value={activeDoctorsCount}
          icon={Activity}
          description="Currently available"
          color="success"
        />
        <DashboardCard
          title="Total Appointments"
          value={appointments.length}
          icon={CalendarCheck}
          description="All statuses combined"
          color="info"
        />
      </section>

      <section className="rounded-card border border-border bg-surface p-6 shadow-card">
        <h3 className="font-display text-base font-bold text-navy">
          Clinic Departments
        </h3>

        {departments.length > 0 ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((dept) => (
              <div
                key={dept.id}
                className="rounded-card border border-border bg-background p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm font-bold text-navy">{dept.name}</p>
                  <StatusBadge status={dept.isActive ? 'ACTIVE' : 'INACTIVE'} size="sm" />
                </div>
                <p className="mt-1.5 text-xs text-text-muted">{dept.description}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4">
            <EmptyState
              icon={Building2}
              title="No departments seeded yet"
              description="LocalStorage seeding populates the 5 clinic departments on Day 5, and Recharts analytics launch in Phase 2."
            />
          </div>
        )}
      </section>
    </AppShell>
  )
}

export default AdminDashboard
