import { useId, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { useApp } from '../../context/useApp'
import { validateDoctorInput } from '../../utils/validation'
import { Button, FormInput, Modal } from '../common'

function DoctorFormBody({ doctor, departments, onClose, onSaved }) {
  const { createDoctor, updateDoctor } = useApp()
  const deptSelectId = useId()
  const availCheckboxId = useId()

  const isEditing = Boolean(doctor)
  const [name, setName] = useState(doctor?.name ?? '')
  const [email, setEmail] = useState(doctor?.email ?? '')
  const [departmentId, setDepartmentId] = useState(
    doctor?.departmentId ?? departments[0]?.id ?? ''
  )
  const [specialty, setSpecialty] = useState(
    doctor?.specialty ?? departments[0]?.name ?? ''
  )
  const [experience, setExperience] = useState(
    doctor ? String(doctor.experience) : '5'
  )
  const [consultationFee, setConsultationFee] = useState(
    doctor ? String(doctor.consultationFee) : '75'
  )
  const [available, setAvailable] = useState(doctor?.available ?? true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleDepartmentChange = (nextDeptId) => {
    setDepartmentId(nextDeptId)
    if (!isEditing) {
      const matchedDept = departments.find((d) => d.id === nextDeptId)
      if (matchedDept) {
        setSpecialty(matchedDept.name)
      }
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (String(experience).trim() === '') {
      setError('Experience must be a whole number between 0 and 70 years.')
      return
    }
    const payload = {
      name,
      email,
      specialty,
      experience: Number(experience),
      consultationFee: Number(consultationFee),
      departmentId,
      available,
    }

    const validation = validateDoctorInput(payload)
    if (!validation.ok) {
      setError(validation.error)
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const result = isEditing
        ? await updateDoctor(doctor.id, payload)
        : await createDoctor(payload)

      if (!result.ok) {
        setError(result.error)
        return
      }

      onSaved?.(result)
      onClose?.()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormInput
        label="Doctor Name (Fictional)"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        placeholder="e.g., Dr. Priya Sen"
      />

      <FormInput
        label="Demo Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        placeholder="name@demo.mediqueue.local"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor={deptSelectId}
            className="block text-sm font-medium text-text-primary"
          >
            Department <span className="text-error">*</span>
          </label>
          <select
            id={deptSelectId}
            required
            value={departmentId}
            onChange={(e) => handleDepartmentChange(e.target.value)}
            className="w-full rounded-control border border-border bg-surface px-3.5 py-2.5 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
          >
            <option value="">Select department...</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
                {!dept.isActive ? ' (Inactive)' : ''}
              </option>
            ))}
          </select>
        </div>

        <FormInput
          label="Specialty"
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          required
          placeholder="e.g., Cardiology"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput
          label="Experience (Years)"
          type="number"
          value={experience}
          onChange={(e) => setExperience(e.target.value)}
          required
          placeholder="e.g., 8"
        />
        <FormInput
          label="Consultation Fee ($)"
          type="number"
          value={consultationFee}
          onChange={(e) => setConsultationFee(e.target.value)}
          required
          placeholder="e.g., 80"
        />
      </div>

      <label
        htmlFor={availCheckboxId}
        className="flex items-center gap-2.5 rounded-control border border-border bg-background px-3.5 py-2.5 text-sm text-navy cursor-pointer"
      >
        <input
          id={availCheckboxId}
          type="checkbox"
          checked={available}
          onChange={(e) => setAvailable(e.target.checked)}
          className="h-4 w-4 accent-primary"
        />
        <span>Available for new bookings and walk-ins</span>
      </label>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-control border border-error/30 bg-error/10 px-3 py-2 text-xs font-medium text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={submitting}>
          {isEditing ? 'Save Changes' : 'Create Doctor'}
        </Button>
      </div>
    </form>
  )
}

/**
 * Accessible Add/Edit Doctor modal resetting internal state cleanly on every open.
 */
function DoctorFormModal({
  isOpen,
  onClose,
  doctor = null,
  departments = [],
  onSaved,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={doctor ? `Edit ${doctor.name}` : 'Add Fictional Doctor'}
    >
      {isOpen ? (
        <DoctorFormBody
          key={doctor?.id ?? 'new-doctor'}
          doctor={doctor}
          departments={departments}
          onClose={onClose}
          onSaved={onSaved}
        />
      ) : null}
    </Modal>
  )
}

export default DoctorFormModal
