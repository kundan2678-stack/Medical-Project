import { useId, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { useApp } from '../../context/useApp'
import {
  MAX_CONSULTATION_FEE,
  MAX_EXPERIENCE_YEARS,
  MIN_CONSULTATION_FEE,
  MIN_EXPERIENCE_YEARS,
  normalizeEmail,
  normalizePersonName,
  validateDoctorInput,
} from '../../utils/validation'
import {
  createEmailInputProps,
  createPersonNameInputProps,
  createStrictIntegerInputProps,
} from '../../utils/formInputGuards'
import { Button, FormInput, Modal } from '../common'

function DoctorFormBody({ doctor, departments, onClose, onSaved }) {
  const { createDoctor, updateDoctor } = useApp()
  const deptSelectId = useId()
  const deptErrorId = useId()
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
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleDepartmentChange = (nextDeptId) => {
    setDepartmentId(nextDeptId)
    clearFieldError('departmentId')
    if (!isEditing) {
      const matchedDept = departments.find((d) => d.id === nextDeptId)
      if (matchedDept) {
        setSpecialty(matchedDept.name)
        clearFieldError('specialty')
      }
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setError('')
    setFieldErrors({})

    const rawPayload = {
      name: normalizePersonName(name),
      email: normalizeEmail(email),
      specialty: normalizePersonName(specialty),
      experience,
      consultationFee,
      departmentId,
      available,
    }

    const validation = validateDoctorInput(rawPayload)
    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors)
      setError(validation.error)
      return
    }

    const payload = {
      ...rawPayload,
      experience: Number(experience),
      consultationFee: Number(consultationFee),
    }

    setSubmitting(true)
    try {
      const result = isEditing
        ? await updateDoctor(doctor.id, payload)
        : await createDoctor(payload)

      if (!result.ok) {
        if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
          setFieldErrors(result.fieldErrors)
        }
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
        label="Doctor Name"
        required
        placeholder="e.g., Dr. Sarah Patel"
        error={fieldErrors.name}
        {...createPersonNameInputProps(name, (val) => {
          setName(val)
          clearFieldError('name')
        })}
      />

      <FormInput
        label="Email Address"
        required
        placeholder="doctor@yourclinic.org"
        error={fieldErrors.email}
        {...createEmailInputProps(email, (val) => {
          setEmail(val)
          clearFieldError('email')
        })}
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
            aria-invalid={Boolean(fieldErrors.departmentId)}
            aria-describedby={fieldErrors.departmentId ? deptErrorId : undefined}
            className={`w-full rounded-control border bg-surface px-3.5 py-2.5 text-sm text-text-primary focus:outline-none focus:ring-2 ${
              fieldErrors.departmentId
                ? 'border-error focus:border-error focus:ring-error/25'
                : 'border-border focus:border-primary focus:ring-primary/25'
            }`}
          >
            <option value="">Select department...</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
                {!dept.isActive ? ' (Inactive)' : ''}
              </option>
            ))}
          </select>
          {fieldErrors.departmentId && (
            <p
              id={deptErrorId}
              role="alert"
              className="text-xs font-medium text-error"
            >
              {fieldErrors.departmentId}
            </p>
          )}
        </div>

        <FormInput
          label="Specialty"
          value={specialty}
          maxLength={80}
          onChange={(e) => {
            setSpecialty(e.target.value)
            clearFieldError('specialty')
          }}
          error={fieldErrors.specialty}
          required
          placeholder="e.g., Cardiology"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput
          label="Experience (Years)"
          required
          placeholder="0–70"
          error={fieldErrors.experience}
          {...createStrictIntegerInputProps(
            experience,
            (val) => {
              setExperience(val)
              clearFieldError('experience')
            },
            {
              min: MIN_EXPERIENCE_YEARS,
              max: MAX_EXPERIENCE_YEARS,
              maxLength: 2,
            }
          )}
        />
        <FormInput
          label="Consultation Fee ($)"
          required
          placeholder="1–5000"
          error={fieldErrors.consultationFee}
          {...createStrictIntegerInputProps(
            consultationFee,
            (val) => {
              setConsultationFee(val)
              clearFieldError('consultationFee')
            },
            {
              min: MIN_CONSULTATION_FEE,
              max: MAX_CONSULTATION_FEE,
              maxLength: 4,
            }
          )}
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

      {error && Object.keys(fieldErrors).length === 0 && (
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
        <Button
          type="submit"
          variant="primary"
          loading={submitting}
          disabled={submitting}
        >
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
      title={doctor ? `Edit ${doctor.name}` : 'Add Doctor'}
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
