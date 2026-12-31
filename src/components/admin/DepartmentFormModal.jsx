import { useId, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { useApp } from '../../context/useApp'
import { normalizePersonName, validateDepartmentInput } from '../../utils/validation'
import { Button, FormInput, Modal } from '../common'

function DepartmentFormBody({ department, onClose, onSaved }) {
  const { createDepartment, updateDepartment } = useApp()
  const descId = useId()
  const descErrorId = useId()
  const activeId = useId()

  const isEditing = Boolean(department)
  const [name, setName] = useState(department?.name ?? '')
  const [description, setDescription] = useState(department?.description ?? '')
  const [isActive, setIsActive] = useState(department?.isActive ?? true)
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

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setError('')
    setFieldErrors({})

    const payload = {
      name: normalizePersonName(name),
      description: description.trim(),
      isActive,
    }
    const validation = validateDepartmentInput(payload)
    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors)
      setError(validation.error)
      return
    }

    setSubmitting(true)
    try {
      const result = isEditing
        ? await updateDepartment(department.id, payload)
        : await createDepartment(payload)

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
        label="Department Name"
        value={name}
        maxLength={60}
        onChange={(e) => {
          setName(e.target.value)
          clearFieldError('name')
        }}
        error={fieldErrors.name}
        required
        placeholder="e.g., Neurology"
      />

      <div className="space-y-1.5">
        <label htmlFor={descId} className="block text-sm font-medium text-text-primary">
          Description <span className="text-error">*</span>
        </label>
        <textarea
          id={descId}
          rows={3}
          maxLength={300}
          required
          value={description}
          onChange={(e) => {
            setDescription(e.target.value)
            clearFieldError('description')
          }}
          aria-invalid={Boolean(fieldErrors.description)}
          aria-describedby={fieldErrors.description ? descErrorId : undefined}
          placeholder="Short summary of services offered by this department..."
          className={`w-full rounded-control border bg-surface px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted/70 focus:outline-none focus:ring-2 ${
            fieldErrors.description
              ? 'border-error focus:border-error focus:ring-error/25'
              : 'border-border focus:border-primary focus:ring-primary/25'
          }`}
        />
        {fieldErrors.description && (
          <p id={descErrorId} role="alert" className="text-xs font-medium text-error">
            {fieldErrors.description}
          </p>
        )}
      </div>

      <label
        htmlFor={activeId}
        className="flex items-center gap-2.5 rounded-control border border-border bg-background px-3.5 py-2.5 text-sm text-navy cursor-pointer"
      >
        <input
          id={activeId}
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="h-4 w-4 accent-primary"
        />
        <span>Department is active</span>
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
          {isEditing ? 'Save Changes' : 'Create Department'}
        </Button>
      </div>
    </form>
  )
}

/**
 * Accessible Add/Edit Department modal resetting state cleanly on every open.
 */
function DepartmentFormModal({ isOpen, onClose, department = null, onSaved }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={department ? `Edit ${department.name}` : 'Add Department'}
    >
      {isOpen ? (
        <DepartmentFormBody
          key={department?.id ?? 'new-dept'}
          department={department}
          onClose={onClose}
          onSaved={onSaved}
        />
      ) : null}
    </Modal>
  )
}

export default DepartmentFormModal
