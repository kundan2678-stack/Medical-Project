import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Stethoscope, X } from 'lucide-react'
import { useApp } from '../../context/useApp'
import useCurrentDate from '../../hooks/useCurrentDate'
import { filterAndSortDoctors } from '../../utils/doctorRules'
import { getSlotBreakdownForDoctor } from '../../utils/appointmentRules'
import { formatDisplayDate, formatTimeSlotLabel } from '../../utils/dateHelpers'
import { EmptyState, SearchBar } from '../../components/common'
import BookingModal from '../../components/appointments/BookingModal'
import DoctorCard from '../../components/doctors/DoctorCard'
import DoctorProfileModal from '../../components/doctors/DoctorProfileModal'
import AppShell from '../../components/layout/AppShell'

/**
 * Patient Doctor Directory page supporting search, department/availability filters, sorting,
 * doctor profile inspection, and live appointment booking.
 */
function DoctorDirectoryPage() {
  const { doctors, departments, schedules, occupiedSlots } = useApp()
  const todayIso = useCurrentDate()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('all')
  const [sortBy, setSortBy] = useState('name-asc')

  const [profileDoctor, setProfileDoctor] = useState(null)
  const [bookingDoctor, setBookingDoctor] = useState(null)
  const [bookedConfirmation, setBookedConfirmation] = useState(null)

  const departmentsById = useMemo(
    () => new Map(departments.map((dept) => [dept.id, dept])),
    [departments]
  )

  const filteredDoctors = useMemo(
    () =>
      filterAndSortDoctors(doctors, {
        query: searchQuery,
        departmentId: selectedDepartment,
        availableOnly: availabilityFilter === 'available',
        sortBy,
      }),
    [doctors, searchQuery, selectedDepartment, availabilityFilter, sortBy]
  )

  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedDepartment('')
    setAvailabilityFilter('all')
    setSortBy('name-asc')
  }

  return (
    <AppShell title="Find Doctors">
      <section className="rounded-card border border-border bg-surface p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-navy">
              Clinic Doctor Directory
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              Search specialists by name or specialty, filter by department, and book an
              open slot.
            </p>
          </div>
          <span className="rounded-sm-token bg-background px-3 py-1 text-xs font-semibold text-text-muted">
            Showing {filteredDoctors.length} of {doctors.length} doctors
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search by doctor name or specialty..."
              ariaLabel="Search doctors"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="dept-filter" className="sr-only">
              Filter by department
            </label>
            <select
              id="dept-filter"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="w-full rounded-control border border-border bg-surface px-3 py-2.5 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            >
              <option value="">All Departments</option>
              {departments
                .filter((dept) => dept.isActive)
                .map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="availability-filter" className="sr-only">
              Filter by availability
            </label>
            <select
              id="availability-filter"
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="w-full rounded-control border border-border bg-surface px-3 py-2.5 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            >
              <option value="all">All Statuses</option>
              <option value="available">Available Only</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="sort-doctors" className="sr-only">
              Sort doctors
            </label>
            <select
              id="sort-doctors"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-control border border-border bg-surface px-3 py-2.5 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            >
              <option value="name-asc">Name (A–Z)</option>
              <option value="experience-desc">Experience (High–Low)</option>
              <option value="fee-asc">Fee (Low–High)</option>
              <option value="fee-desc">Fee (High–Low)</option>
            </select>
          </div>
        </div>
      </section>

      {bookedConfirmation && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-success/30 bg-success/10 px-4 py-3 text-sm text-navy"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <span>
              Appointment booked for{' '}
              <strong>{formatDisplayDate(bookedConfirmation.date)}</strong> at{' '}
              <strong className="font-mono">
                {formatTimeSlotLabel(bookedConfirmation.time)}
              </strong>
              .
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/patient/appointments"
              className="text-xs font-semibold text-primary hover:underline"
            >
              View My Appointments
            </Link>
            <button
              type="button"
              onClick={() => setBookedConfirmation(null)}
              aria-label="Dismiss booking confirmation"
              className="rounded-sm-token p-1 hover:bg-success/15 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {filteredDoctors.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title={
            doctors.length === 0
              ? 'No specialists listed yet'
              : 'No doctors match your filters'
          }
          description={
            doctors.length === 0
              ? 'Clinic doctors will appear here once added by your administrator.'
              : 'Try adjusting your search keywords, department, or availability filter.'
          }
          actionLabel={doctors.length > 0 ? 'Reset Filters' : undefined}
          onAction={doctors.length > 0 ? handleResetFilters : undefined}
        />
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredDoctors.map((doctor) => {
            const dept = departmentsById.get(doctor.departmentId)
            const todayBreakdown = getSlotBreakdownForDoctor({
              doctor,
              date: todayIso,
              schedules,
              appointments: occupiedSlots,
            })

            return (
              <DoctorCard
                key={doctor.id}
                doctor={doctor}
                departmentName={dept?.name ?? doctor.specialty}
                openSlotsToday={todayBreakdown.availableSlots.length}
                onView={setProfileDoctor}
                onBook={setBookingDoctor}
              />
            )
          })}
        </section>
      )}

      <DoctorProfileModal
        isOpen={Boolean(profileDoctor)}
        onClose={() => setProfileDoctor(null)}
        doctor={profileDoctor}
        department={
          profileDoctor ? departmentsById.get(profileDoctor.departmentId) ?? null : null
        }
        schedules={schedules}
        appointments={occupiedSlots}
        onBook={setBookingDoctor}
      />

      <BookingModal
        isOpen={Boolean(bookingDoctor)}
        onClose={() => setBookingDoctor(null)}
        doctor={bookingDoctor}
        departmentName={
          bookingDoctor
            ? departmentsById.get(bookingDoctor.departmentId)?.name ?? bookingDoctor.specialty
            : ''
        }
        schedules={schedules}
        appointments={occupiedSlots}
        onBooked={setBookedConfirmation}
      />
    </AppShell>
  )
}

export default DoctorDirectoryPage
