import { useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Edit3,
  Plus,
  Power,
  Trash2,
} from 'lucide-react'
import { useApp } from '../../context/useApp'
import { Button, EmptyState, Modal, StatusBadge } from '../../components/common'
import DepartmentFormModal from '../../components/admin/DepartmentFormModal'
import AppShell from '../../components/layout/AppShell'

function DeleteDepartmentModalBody({
  department,
  doctorCount,
  appointmentCount,
  onClose,
  onDeleted,
}) {
  const { deleteDepartment } = useApp()
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const handleConfirm = async () => {
    setDeleting(true)
    setError('')
    try {
      const result = await deleteDepartment(department.id)

      if (!result.ok) {
        setError(result.error)
        return
      }
      onDeleted?.(department)
      onClose?.()
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-text-muted">
        Delete <strong className="text-navy">{department.name}</strong>? Departments with
        assigned doctors or linked appointments are protected and cannot be deleted silently.
      </p>

      {(doctorCount > 0 || appointmentCount > 0) && (
        <div className="rounded-control border border-warning/35 bg-warning/10 px-3.5 py-2.5 text-xs text-navy">
          Linked records: <strong>{doctorCount} doctor(s)</strong> and{' '}
          <strong>{appointmentCount} appointment(s)</strong>.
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
          Delete Department
        </Button>
      </div>
    </div>
  )
}

/**
 * Admin Departments Management page (`/admin/departments`).
 */
function AdminDepartmentsPage() {
  const {
    departments,
    doctors,
    appointments,
    updateDepartment,
  } = useApp()

  const [feedback, setFeedback] = useState(null)
  const [togglingId, setTogglingId] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingDept, setEditingDept] = useState(null)
  const [deletingDept, setDeletingDept] = useState(null)

  const statsByDepartment = useMemo(() => {
    const map = new Map()
    departments.forEach((dept) => {
      const deptDoctors = doctors.filter((d) => d.departmentId === dept.id)
      const deptAppts = appointments.filter((a) => a.departmentId === dept.id)
      map.set(dept.id, {
        doctorCount: deptDoctors.length,
        activeDoctorCount: deptDoctors.filter((d) => d.available).length,
        appointmentCount: deptAppts.length,
      })
    })
    return map
  }, [departments, doctors, appointments])

  const handleToggleActive = async (dept) => {
    setTogglingId(dept.id)
    try {
      const result = await updateDepartment(dept.id, {
        name: dept.name,
        description: dept.description,
        isActive: !dept.isActive,
      })
      if (!result.ok) {
        setFeedback({ type: 'error', text: result.error })
        return
      }
      setFeedback({
        type: result.warning ? 'warning' : 'success',
        text:
          result.warning ??
          `${dept.name} marked ${result.data.isActive ? 'Active' : 'Inactive'}.`,
      })
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <AppShell title="Manage Departments">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-5 shadow-card">
        <div>
          <h2 className="font-display text-lg font-bold text-navy">
            Clinic Departments
          </h2>
          <p className="mt-0.5 text-sm text-text-muted">
            Create or edit medical departments, toggle active status, and review assigned
            doctor &amp; appointment counts.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            setEditingDept(null)
            setFormOpen(true)
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Department</span>
        </Button>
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

      {departments.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No departments yet"
          description="Add your first clinic department to assign doctors."
        />
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {departments.map((dept) => {
            const stats = statsByDepartment.get(dept.id) ?? {
              doctorCount: 0,
              activeDoctorCount: 0,
              appointmentCount: 0,
            }
            return (
              <article
                key={dept.id}
                className="flex flex-col justify-between rounded-card border border-border bg-surface p-5 shadow-card"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-navy">
                      {dept.name}
                    </h3>
                    <StatusBadge
                      status={dept.isActive ? 'ACTIVE' : 'INACTIVE'}
                      size="sm"
                    />
                  </div>

                  <p className="text-xs leading-relaxed text-text-muted">
                    {dept.description}
                  </p>

                  <div className="grid grid-cols-3 gap-2 rounded-control border border-border bg-background p-3 text-center">
                    <div>
                      <p className="font-display text-base font-bold text-navy">
                        {stats.doctorCount}
                      </p>
                      <p className="text-[10px] text-text-muted">Doctors</p>
                    </div>
                    <div>
                      <p className="font-display text-base font-bold text-success">
                        {stats.activeDoctorCount}
                      </p>
                      <p className="text-[10px] text-text-muted">Available</p>
                    </div>
                    <div>
                      <p className="font-display text-base font-bold text-primary">
                        {stats.appointmentCount}
                      </p>
                      <p className="text-[10px] text-text-muted">Visits</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    loading={togglingId === dept.id}
                    onClick={() => handleToggleActive(dept)}
                  >
                    <Power className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{dept.isActive ? 'Deactivate' : 'Activate'}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingDept(dept)
                      setFormOpen(true)
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setDeletingDept(dept)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </Button>
                </div>
              </article>
            )
          })}
        </section>
      )}

      <DepartmentFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditingDept(null)
        }}
        department={editingDept}
        onSaved={(result) =>
          setFeedback({
            type: result.warning ? 'warning' : 'success',
            text: result.warning ?? `Saved department "${result.data.name}".`,
          })
        }
      />

      <Modal
        isOpen={Boolean(deletingDept)}
        onClose={() => setDeletingDept(null)}
        title="Delete Department?"
      >
        {deletingDept ? (
          <DeleteDepartmentModalBody
            key={deletingDept.id}
            department={deletingDept}
            doctorCount={statsByDepartment.get(deletingDept.id)?.doctorCount ?? 0}
            appointmentCount={
              statsByDepartment.get(deletingDept.id)?.appointmentCount ?? 0
            }
            onClose={() => setDeletingDept(null)}
            onDeleted={(removed) =>
              setFeedback({
                type: 'success',
                text: `Deleted department "${removed.name}".`,
              })
            }
          />
        ) : null}
      </Modal>
    </AppShell>
  )
}

export default AdminDepartmentsPage
