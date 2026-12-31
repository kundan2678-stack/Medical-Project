import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, CheckCircle2, Stethoscope, X } from 'lucide-react'
import { useApp } from '../../context/useApp'
import useCurrentDate from '../../hooks/useCurrentDate'
import { isUpcomingAppointment } from '../../utils/appointmentRules'
import { EmptyState, SearchBar } from '../../components/common'
import AppointmentDetailsModal from '../../components/appointments/AppointmentDetailsModal'
import AppointmentTable from '../../components/appointments/AppointmentTable'
import CancelAppointmentModal from '../../components/appointments/CancelAppointmentModal'
import RescheduleModal from '../../components/appointments/RescheduleModal'
import AppShell from '../../components/layout/AppShell'

const STATUS_TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'UPCOMING', label: 'Upcoming' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'CANCELLED', label: 'Cancelled' },
]

/**
 * Patient Appointments management page (list, search, status tabs, details, reschedule, cancel).
 */
function PatientAppointmentsPage() {
  const {
    currentPatient,
    doctors,
    departments,
    schedules,
    appointments,
    occupiedSlots,
    queueTokens,
  } = useApp()
  const todayIso = useCurrentDate()

  const [statusTab, setStatusTab] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [feedbackMessage, setFeedbackMessage] = useState('')

  const [detailsAppt, setDetailsAppt] = useState(null)
  const [rescheduleAppt, setRescheduleAppt] = useState(null)
  const [cancelAppt, setCancelAppt] = useState(null)

  const doctorsById = useMemo(
    () => new Map(doctors.map((doc) => [doc.id, doc])),
    [doctors]
  )
  const departmentsById = useMemo(
    () => new Map(departments.map((dept) => [dept.id, dept])),
    [departments]
  )
  const tokensById = useMemo(
    () => new Map(queueTokens.map((tok) => [tok.id, tok])),
    [queueTokens]
  )

  const myAppointments = useMemo(() => {
    if (!currentPatient) return []
    return [...appointments]
      .filter((appt) => appt.patientId === currentPatient.id)
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
  }, [appointments, currentPatient])

  const tabCounts = useMemo(
    () => ({
      ALL: myAppointments.length,
      UPCOMING: myAppointments.filter((a) => isUpcomingAppointment(a, todayIso)).length,
      COMPLETED: myAppointments.filter((a) => a.status === 'COMPLETED').length,
      CANCELLED: myAppointments.filter((a) => a.status === 'CANCELLED').length,
    }),
    [myAppointments, todayIso]
  )

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return myAppointments.filter((appt) => {
      if (statusTab === 'UPCOMING' && !isUpcomingAppointment(appt, todayIso)) {
        return false
      }
      if (statusTab === 'COMPLETED' && appt.status !== 'COMPLETED') {
        return false
      }
      if (statusTab === 'CANCELLED' && appt.status !== 'CANCELLED') {
        return false
      }
      if (!q) return true

      const doc = doctorsById.get(appt.doctorId)
      const dept = departmentsById.get(appt.departmentId)
      return (
        appt.id.toLowerCase().includes(q) ||
        appt.date.toLowerCase().includes(q) ||
        (doc?.name.toLowerCase().includes(q) ?? false) ||
        (doc?.specialty.toLowerCase().includes(q) ?? false) ||
        (dept?.name.toLowerCase().includes(q) ?? false)
      )
    })
  }, [myAppointments, statusTab, searchQuery, doctorsById, departmentsById, todayIso])

  return (
    <AppShell title="My Appointments">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-5 shadow-card">
        <div>
          <h2 className="font-display text-lg font-bold text-navy">
            Manage Your Clinic Visits
          </h2>
          <p className="mt-0.5 text-sm text-text-muted">
            View appointment details, queue tokens, reschedule open slots, or cancel visits.
          </p>
        </div>

        <Link
          to="/patient/doctors"
          className="inline-flex items-center gap-2 rounded-control bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90"
        >
          <Stethoscope className="h-4 w-4" aria-hidden="true" />
          <span>Book New Appointment</span>
        </Link>
      </section>

      {feedbackMessage && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-card border border-success/30 bg-success/10 px-4 py-3 text-sm text-navy"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <span>{feedbackMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMessage('')}
            aria-label="Dismiss appointment notice"
            className="rounded-sm-token p-1 hover:bg-success/15 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter appointments">
          {STATUS_TABS.map((tab) => {
            const active = statusTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-control px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-white'
                    : 'bg-background text-text-muted hover:text-navy'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-sm-token px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-surface text-text-muted'
                  }`}
                >
                  {tabCounts[tab.id]}
                </span>
              </button>
            )
          })}
        </div>

        <div className="w-full sm:w-72">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search doctor, specialty, or date..."
            ariaLabel="Search appointments"
          />
        </div>
      </section>

      {filteredAppointments.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={
            myAppointments.length === 0
              ? 'No appointments booked yet'
              : 'No appointments match this filter'
          }
          description={
            myAppointments.length === 0
              ? 'Find a clinic specialist to reserve your first appointment.'
              : 'Try switching status tabs or clearing your search.'
          }
          actionLabel={searchQuery || statusTab !== 'ALL' ? 'Show All Visits' : undefined}
          onAction={
            searchQuery || statusTab !== 'ALL'
              ? () => {
                  setStatusTab('ALL')
                  setSearchQuery('')
                }
              : undefined
          }
        />
      ) : (
        <AppointmentTable
          appointments={filteredAppointments}
          doctorsById={doctorsById}
          departmentsById={departmentsById}
          tokensById={tokensById}
          onView={setDetailsAppt}
          onReschedule={setRescheduleAppt}
          onCancel={setCancelAppt}
        />
      )}

      <AppointmentDetailsModal
        isOpen={Boolean(detailsAppt)}
        onClose={() => setDetailsAppt(null)}
        appointment={detailsAppt}
        doctor={detailsAppt ? doctorsById.get(detailsAppt.doctorId) ?? null : null}
        department={
          detailsAppt ? departmentsById.get(detailsAppt.departmentId) ?? null : null
        }
        token={detailsAppt?.tokenId ? tokensById.get(detailsAppt.tokenId) ?? null : null}
        onReschedule={setRescheduleAppt}
        onCancel={setCancelAppt}
      />

      <RescheduleModal
        isOpen={Boolean(rescheduleAppt)}
        onClose={() => setRescheduleAppt(null)}
        appointment={rescheduleAppt}
        doctor={rescheduleAppt ? doctorsById.get(rescheduleAppt.doctorId) ?? null : null}
        schedules={schedules}
        appointments={occupiedSlots}
        onRescheduled={(updated) =>
          setFeedbackMessage(
            `Appointment rescheduled to ${updated.date} at ${updated.time}.`
          )
        }
      />

      <CancelAppointmentModal
        isOpen={Boolean(cancelAppt)}
        onClose={() => setCancelAppt(null)}
        appointment={cancelAppt}
        doctor={cancelAppt ? doctorsById.get(cancelAppt.doctorId) ?? null : null}
        onCancelled={() =>
          setFeedbackMessage('Appointment cancelled and slot released.')
        }
      />
    </AppShell>
  )
}

export default PatientAppointmentsPage
