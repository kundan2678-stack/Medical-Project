import { useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Plus,
  Power,
  Stethoscope,
  Trash2,
} from 'lucide-react'
import { useApp } from '../../context/useApp'
import { ACTIVE_SLOT_STATUSES } from '../../utils/appointmentRules'
import { Button, EmptyState, Modal, SearchBar, StatusBadge } from '../../components/common'
import DoctorFormModal from '../../components/admin/DoctorFormModal'
import AppShell from '../../components/layout/AppShell'

function DeleteDoctorModalBody({
  doctor,
  activeCount,
  onClose,
  onDeleted,
}) {
  const { deleteDoctor } = useApp()
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const handleConfirm = async () => {
    setDeleting(true)
    setError('')
    try {
      const result = await deleteDoctor(doctor.id)

      if (!result.ok) {
        setError(result.error)
        return
      }
      onDeleted?.(doctor)
      onClose?.()
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-text-muted">
        Attempt to delete <strong className="text-navy">{doctor.name}</strong>? Doctors
        with active or historical appointments are protected from accidental deletion.
      </p>

      {activeCount > 0 && (
        <div className="rounded-control border border-warning/35 bg-warning/10 px-3.5 py-2.5 text-xs text-navy">
          This doctor currently has <strong>{activeCount} active appointment(s)</strong>.
          Deletion will be blocked; consider marking them Unavailable instead.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-control border border-error/30 bg-error/10 px-3.5 py-2.5 text-xs font-medium text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" loading={deleting} onClick={handleConfirm}>
          Delete Doctor
        </Button>
      </div>
    </div>
  )
}

/**
 * Admin Doctor Management page (`/admin/doctors`).
 */
function AdminDoctorsPage() {
  const {
    doctors,
    departments,
    appointments,
    updateDoctorAvailability,
  } = useApp()

  const [searchQuery, setSearchQuery] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('all')
  const [feedback, setFeedback] = useState(null)
  const [togglingId, setTogglingId] = useState(null)

  const [formModalOpen, setFormModalOpen] = useState(false)
  const [editingDoctor, setEditingDoctor] = useState(null)
  const [deletingDoctor, setDeletingDoctor] = useState(null)

  const departmentsById = useMemo(
    () => new Map(departments.map((d) => [d.id, d])),
    [departments]
  )

  const appointmentStatsByDoctor = useMemo(() => {
    const map = new Map()
    appointments.forEach((appt) => {
      const current = map.get(appt.doctorId) ?? { total: 0, active: 0 }
      current.total += 1
      if (ACTIVE_SLOT_STATUSES.includes(appt.status)) {
        current.active += 1
      }
      map.set(appt.doctorId, current)
    })
    return map
  }, [appointments])

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return doctors
      .filter((doc) => {
        if (departmentFilter && doc.departmentId !== departmentFilter) return false
        if (availabilityFilter === 'available' && !doc.available) return false
        if (availabilityFilter === 'unavailable' && doc.available) return false
        if (!q) return true
        return (
          doc.name.toLowerCase().includes(q) ||
          doc.email.toLowerCase().includes(q) ||
          doc.specialty.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [doctors, searchQuery, departmentFilter, availabilityFilter])

  const handleToggleAvailability = async (doctor) => {
    setTogglingId(doctor.id)
    try {
      const result = await updateDoctorAvailability(doctor.id, !doctor.available)
      if (!result.ok) {
        setFeedback({ type: 'error', text: result.error })
        return
      }
      setFeedback({
        type: result.warning ? 'warning' : 'success',
        text:
          result.warning ??
          `${doctor.name} marked ${result.data.available ? 'Available' : 'Unavailable'}.`,
      })
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <AppShell title="Manage Doctors">
      <section className="rounded-card border border-border bg-surface p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-navy">
              Clinic Doctor Roster
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              Add specialists, edit profiles, toggle booking availability, and protect
              active visits.
            </p>
          </div>
          <Button
            variant="primary"
            onClick={() => {
              setEditingDoctor(null)
              setFormModalOpen(true)
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Doctor</span>
          </Button>
        </div>

        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-6">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search name, email, or specialty..."
              ariaLabel="Search clinic doctors"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="admin-dept-filter" className="sr-only">
              Filter by department
            </label>
            <select
              id="admin-dept-filter"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full rounded-control border border-border bg-surface px-3 py-2.5 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="admin-avail-filter" className="sr-only">
              Filter by availability
            </label>
            <select
              id="admin-avail-filter"
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="w-full rounded-control border border-border bg-surface px-3 py-2.5 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            >
              <option value="all">All Statuses</option>
              <option value="available">Available Only</option>
              <option value="unavailable">Unavailable Only</option>
            </select>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2 rounded-card border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-error/30 bg-error/10 text-error'
              : feedback.type === 'warning'
                ? 'border-warning/35 bg-warning/10 text-navy'
                : 'border-success/30 bg-success/10 text-navy'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
          ) : (
            <AlertTriangle
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                feedback.type === 'error' ? 'text-error' : 'text-warning'
              }`}
              aria-hidden="true"
            />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {filteredDoctors.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title={doctors.length === 0 ? 'No doctors added yet' : 'No doctors match your filters'}
          description={
            doctors.length === 0
              ? 'Create departments first if needed, then add your clinic doctors.'
              : 'Try clearing search filters or add a new doctor.'
          }
          actionLabel={
            doctors.length === 0
              ? departments.length > 0
                ? 'Add Doctor'
                : undefined
              : 'Clear Filters'
          }
          onAction={
            doctors.length === 0
              ? departments.length > 0
                ? () => {
                    setEditingDoctor(null)
                    setFormModalOpen(true)
                  }
                : undefined
              : () => {
                  setSearchQuery('')
                  setDepartmentFilter('')
                  setAvailabilityFilter('all')
                }
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-card border border-border bg-surface shadow-card md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-background/70 text-xs font-semibold uppercase tracking-wider text-text-muted">
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Experience / Fee</th>
                  <th className="px-4 py-3">Visits</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredDoctors.map((doc) => {
                  const dept = departmentsById.get(doc.departmentId)
                  const stats = appointmentStatsByDoctor.get(doc.id) ?? {
                    total: 0,
                    active: 0,
                  }
                  return (
                    <tr key={doc.id} className="hover:bg-background/40">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-navy">{doc.name}</p>
                        <p className="font-mono text-xs text-text-muted">{doc.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-text-primary">
                          {dept?.name ?? doc.specialty}
                        </p>
                        <p className="text-xs text-text-muted">{doc.specialty}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-medium text-navy">{doc.experience} yrs</p>
                        <p className="font-mono text-text-muted">
                          ${doc.consultationFee}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-text-muted">
                        {stats.active} active / {stats.total} total
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          status={doc.available ? 'ACTIVE' : 'UNAVAILABLE'}
                          size="sm"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            loading={togglingId === doc.id}
                            onClick={() => handleToggleAvailability(doc)}
                          >
                            <Power className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{doc.available ? 'Disable' : 'Enable'}</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditingDoctor(doc)
                              setFormModalOpen(true)
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => setDeletingDoctor(doc)}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards (~375px viewports) */}
          <div className="space-y-3 md:hidden">
            {filteredDoctors.map((doc) => {
              const dept = departmentsById.get(doc.departmentId)
              const stats = appointmentStatsByDoctor.get(doc.id) ?? {
                total: 0,
                active: 0,
              }
              return (
                <article
                  key={doc.id}
                  className="rounded-card border border-border bg-surface p-4 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-navy">{doc.name}</p>
                      <p className="truncate text-xs text-secondary">
                        {dept?.name ?? doc.specialty}
                      </p>
                      <p className="truncate font-mono text-[11px] text-text-muted">
                        {doc.email}
                      </p>
                    </div>
                    <StatusBadge
                      status={doc.available ? 'ACTIVE' : 'UNAVAILABLE'}
                      size="sm"
                    />
                  </div>

                  <p className="text-xs text-text-muted">
                    {doc.experience} yrs ·{' '}
                    <span className="font-mono font-semibold text-navy">
                      ${doc.consultationFee}
                    </span>{' '}
                    · {stats.active} active / {stats.total} total visits
                  </p>

                  <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      loading={togglingId === doc.id}
                      onClick={() => handleToggleAvailability(doc)}
                    >
                      {doc.available ? 'Disable' : 'Enable'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingDoctor(doc)
                        setFormModalOpen(true)
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeletingDoctor(doc)}
                    >
                      Delete
                    </Button>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}

      <DoctorFormModal
        isOpen={formModalOpen}
        onClose={() => {
          setFormModalOpen(false)
          setEditingDoctor(null)
        }}
        doctor={editingDoctor}
        departments={departments}
        onSaved={(result) =>
          setFeedback({
            type: result.warning ? 'warning' : 'success',
            text:
              result.warning ??
              `Saved profile for ${result.data.name}.`,
          })
        }
      />

      <Modal
        isOpen={Boolean(deletingDoctor)}
        onClose={() => setDeletingDoctor(null)}
        title="Delete Doctor?"
      >
        {deletingDoctor ? (
          <DeleteDoctorModalBody
            key={deletingDoctor.id}
            doctor={deletingDoctor}
            activeCount={appointmentStatsByDoctor.get(deletingDoctor.id)?.active ?? 0}
            onClose={() => setDeletingDoctor(null)}
            onDeleted={(removed) =>
              setFeedback({
                type: 'success',
                text: `Deleted doctor ${removed.name}.`,
              })
            }
          />
        ) : null}
      </Modal>
    </AppShell>
  )
}

export default AdminDoctorsPage
