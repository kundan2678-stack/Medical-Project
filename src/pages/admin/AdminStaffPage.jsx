import { useId, useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Plus,
  Power,
  ShieldCheck,
  UserCog,
} from 'lucide-react'
import { useApp } from '../../context/useApp'
import {
  MAX_CONSULTATION_FEE,
  MAX_EXPERIENCE_YEARS,
  MIN_CONSULTATION_FEE,
  MIN_EXPERIENCE_YEARS,
  normalizeEmail,
  normalizePersonName,
  validateDoctorInput,
  validateStaffUserInput,
} from '../../utils/validation'
import {
  createEmailInputProps,
  createPersonNameInputProps,
  createStrictIntegerInputProps,
} from '../../utils/formInputGuards'
import {
  Button,
  EmptyState,
  FormInput,
  Modal,
  StatusBadge,
} from '../../components/common'
import AppShell from '../../components/layout/AppShell'

function CreateStaffModalBody({ doctors, departments, onClose, onSaved }) {
  const { createStaffAccount } = useApp()
  const roleId = useId()
  const passwordId = useId()
  const linkModeId = useId()
  const docSelectId = useId()
  const deptSelectId = useId()

  const [role, setRole] = useState('DOCTOR')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const unlinkedDoctors = useMemo(() => doctors, [doctors])
  const [doctorLinkMode, setDoctorLinkMode] = useState(
    departments.length > 0 ? 'new' : 'existing'
  )
  const [doctorId, setDoctorId] = useState('')
  const [departmentId, setDepartmentId] = useState(departments[0]?.id ?? '')
  const [specialty, setSpecialty] = useState(departments[0]?.name ?? '')
  const [experience, setExperience] = useState('5')
  const [consultationFee, setConsultationFee] = useState('75')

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

    const normalizedName = normalizePersonName(name)
    const normalizedEmail = normalizeEmail(email)
    const staffValidation = validateStaffUserInput({
      name: normalizedName,
      email: normalizedEmail,
      password,
      role,
    })

    let nextErrors = { ...staffValidation.fieldErrors }
    const payload = {
      name: normalizedName,
      email: normalizedEmail,
      password,
      role,
    }

    if (role === 'DOCTOR') {
      if (doctorLinkMode === 'existing') {
        if (!doctorId) {
          nextErrors.doctorId =
            'Please select a doctor profile or switch to Create Linked Doctor Profile.'
        } else {
          payload.doctorId = doctorId
        }
      } else {
        const rawDoctorProfile = {
          specialty: normalizePersonName(specialty),
          experience,
          consultationFee,
          departmentId,
          available: true,
        }
        const docCheck = validateDoctorInput({
          name: payload.name,
          email: payload.email,
          ...rawDoctorProfile,
        })
        if (!docCheck.ok) {
          nextErrors = { ...nextErrors, ...docCheck.fieldErrors }
        } else {
          payload.doctorProfile = {
            ...rawDoctorProfile,
            experience: Number(experience),
            consultationFee: Number(consultationFee),
          }
        }
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      setError(Object.values(nextErrors)[0])
      return
    }

    setSubmitting(true)
    try {
      const result = await createStaffAccount(payload)
      if (!result.ok) {
        if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
          setFieldErrors(result.fieldErrors)
        }
        setError(result.error)
        return
      }
      onSaved?.(result.data)
      onClose?.()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor={roleId} className="block text-sm font-medium text-text-primary">
          Staff Role <span className="text-error">*</span>
        </label>
        <select
          id={roleId}
          value={role}
          onChange={(e) => {
            setRole(e.target.value)
            setError('')
            setFieldErrors({})
          }}
          className="w-full rounded-control border border-border bg-surface px-3.5 py-2.5 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
        >
          <option value="DOCTOR">Doctor</option>
          <option value="RECEPTIONIST">Receptionist</option>
        </select>
        {fieldErrors.role && (
          <p role="alert" className="text-xs font-medium text-error">
            {fieldErrors.role}
          </p>
        )}
      </div>

      <FormInput
        label="Full Name"
        required
        placeholder="e.g., Dr. Sarah Patel"
        error={fieldErrors.name}
        {...createPersonNameInputProps(name, (val) => {
          setName(val)
          clearFieldError('name')
        })}
      />

      <FormInput
        label="Work Email"
        required
        placeholder="name@clinic.org"
        error={fieldErrors.email}
        {...createEmailInputProps(email, (val) => {
          setEmail(val)
          clearFieldError('email')
        })}
      />

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor={passwordId}
            className="block text-sm font-medium text-text-primary"
          >
            Temporary Initial Password
            <span className="ml-1 text-error" aria-hidden="true">
              *
            </span>
          </label>
          <button
            type="button"
            aria-pressed={showPassword}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-medium text-text-muted hover:text-primary cursor-pointer"
          >
            {showPassword ? (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show</span>
              </>
            )}
          </button>
        </div>
        <FormInput
          id={passwordId}
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            clearFieldError('password')
          }}
          error={fieldErrors.password}
          required
          placeholder="Set a strong initial sign-in password"
        />
      </div>

      {role === 'DOCTOR' && (
        <div className="space-y-3 rounded-card border border-border bg-background p-4">
          <div className="space-y-1.5">
            <label
              htmlFor={linkModeId}
              className="block text-xs font-semibold uppercase tracking-wider text-text-muted"
            >
              Doctor Profile Linkage
            </label>
            <select
              id={linkModeId}
              value={doctorLinkMode}
              onChange={(e) => {
                setDoctorLinkMode(e.target.value)
                clearFieldError('doctorId')
              }}
              className="w-full rounded-control border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            >
              <option value="new">Create Linked Doctor Profile</option>
              <option value="existing">Link Existing Doctor Profile</option>
            </select>
          </div>

          {doctorLinkMode === 'existing' ? (
            <div className="space-y-1.5">
              <label
                htmlFor={docSelectId}
                className="block text-xs font-medium text-text-primary"
              >
                Select Doctor Profile <span className="text-error">*</span>
              </label>
              <select
                id={docSelectId}
                value={doctorId}
                onChange={(e) => {
                  setDoctorId(e.target.value)
                  clearFieldError('doctorId')
                }}
                aria-invalid={Boolean(fieldErrors.doctorId)}
                className={`w-full rounded-control border bg-surface px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 ${
                  fieldErrors.doctorId
                    ? 'border-error focus:border-error focus:ring-error/25'
                    : 'border-border focus:border-primary focus:ring-primary/25'
                }`}
              >
                <option value="">Choose doctor profile...</option>
                {unlinkedDoctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name} ({doc.specialty})
                  </option>
                ))}
              </select>
              {fieldErrors.doctorId && (
                <p role="alert" className="text-xs font-medium text-error">
                  {fieldErrors.doctorId}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {departments.length === 0 ? (
                <p className="text-xs font-medium text-warning">
                  Create at least one clinic department before creating a new doctor profile.
                </p>
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label
                        htmlFor={deptSelectId}
                        className="block text-xs font-medium text-text-primary"
                      >
                        Department <span className="text-error">*</span>
                      </label>
                      <select
                        id={deptSelectId}
                        value={departmentId}
                        onChange={(e) => {
                          const nextId = e.target.value
                          setDepartmentId(nextId)
                          clearFieldError('departmentId')
                          const matched = departments.find((d) => d.id === nextId)
                          if (matched) {
                            setSpecialty(matched.name)
                            clearFieldError('specialty')
                          }
                        }}
                        aria-invalid={Boolean(fieldErrors.departmentId)}
                        className={`w-full rounded-control border bg-surface px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 ${
                          fieldErrors.departmentId
                            ? 'border-error focus:border-error focus:ring-error/25'
                            : 'border-border focus:border-primary focus:ring-primary/25'
                        }`}
                      >
                        <option value="">Select department...</option>
                        {departments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.departmentId && (
                        <p role="alert" className="text-xs font-medium text-error">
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
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormInput
                      label="Experience (Years)"
                      required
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
                </>
              )}
            </div>
          )}
        </div>
      )}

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
          Create Staff Account
        </Button>
      </div>
    </form>
  )
}

/**
 * Admin Staff Management page (`/admin/staff`) for creating DOCTOR & RECEPTIONIST
 * accounts and activating/deactivating users.
 */
function AdminStaffPage() {
  const {
    currentUser,
    users,
    doctors,
    departments,
    toggleStaffStatus,
  } = useApp()

  const [roleFilter, setRoleFilter] = useState('STAFF')
  const [modalOpen, setModalOpen] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const doctorsById = useMemo(
    () => new Map(doctors.map((d) => [d.id, d])),
    [doctors]
  )

  const linkedUserIds = useMemo(
    () => new Set(users.filter((u) => u.doctorId).map((u) => u.doctorId)),
    [users]
  )
  const availableDoctorsToLink = useMemo(
    () => doctors.filter((d) => !linkedUserIds.has(d.id)),
    [doctors, linkedUserIds]
  )

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const upperRole = String(u.role).toUpperCase()
      if (roleFilter === 'STAFF') {
        return upperRole !== 'PATIENT'
      }
      if (roleFilter === 'ALL') return true
      return upperRole === roleFilter
    })
  }, [users, roleFilter])

  const handleToggleActive = async (user) => {
    setBusyId(user.id)
    try {
      const res = await toggleStaffStatus(user.id, !user.isActive)
      if (!res.ok) {
        setFeedback({ type: 'error', text: res.error })
        return
      }
      setFeedback({
        type: 'success',
        text: `${user.name} (${res.data.role}) is now ${res.data.isActive ? 'Active' : 'Inactive'}.`,
      })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <AppShell title="Staff Accounts">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-5 shadow-card">
        <div>
          <h2 className="font-display text-lg font-bold text-navy">
            Clinic Staff &amp; User Accounts
          </h2>
          <p className="mt-0.5 text-sm text-text-muted">
            Provision real Doctor and Receptionist credentials and manage active account access.
          </p>
        </div>

        <Button variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Staff Account</span>
        </Button>
      </section>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter account roles">
        {[
          { id: 'STAFF', label: 'Staff & Admins' },
          { id: 'DOCTOR', label: 'Doctors' },
          { id: 'RECEPTIONIST', label: 'Receptionists' },
          { id: 'PATIENT', label: 'Patients' },
          { id: 'ALL', label: 'All Accounts' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={roleFilter === tab.id}
            onClick={() => setRoleFilter(tab.id)}
            className={`rounded-control px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              roleFilter === tab.id
                ? 'bg-primary text-white'
                : 'border border-border bg-surface text-text-muted hover:text-navy'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2 rounded-card border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-error/30 bg-error/10 text-error'
              : 'border-success/30 bg-success/10 text-navy'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {filteredUsers.length === 0 ? (
        <EmptyState
          icon={UserCog}
          title="No accounts in this view"
          description="Use Add Staff Account to create Doctor or Receptionist login credentials."
          actionLabel="Add Staff Account"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="overflow-x-auto rounded-card border border-border bg-surface shadow-card">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-background/70 text-xs font-semibold uppercase tracking-wider text-text-muted">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Linked Profile</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredUsers.map((user) => {
                const upperRole = String(user.role).toUpperCase()
                const linkedDoctor = user.doctorId ? doctorsById.get(user.doctorId) : null
                const isSelf = currentUser?.id === user.id
                return (
                  <tr key={user.id} className="hover:bg-background/40">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-navy">{user.name}</p>
                      <p className="font-mono text-xs text-text-muted">{user.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 rounded-sm-token bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                        {upperRole === 'ADMIN' && (
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        )}
                        {upperRole}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-text-muted">
                      {linkedDoctor
                        ? `${linkedDoctor.name} (${linkedDoctor.specialty})`
                        : upperRole === 'DOCTOR'
                          ? 'Unlinked'
                          : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge
                        status={user.isActive ? 'ACTIVE' : 'INACTIVE'}
                        size="sm"
                      />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isSelf && user.isActive}
                        loading={busyId === user.id}
                        title={
                          isSelf && user.isActive
                            ? 'You cannot deactivate your own active Admin account'
                            : undefined
                        }
                        onClick={() => handleToggleActive(user)}
                      >
                        <Power className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{user.isActive ? 'Deactivate' : 'Activate'}</span>
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Staff Account"
      >
        {modalOpen ? (
          <CreateStaffModalBody
            doctors={availableDoctorsToLink}
            departments={departments}
            onClose={() => setModalOpen(false)}
            onSaved={(created) =>
              setFeedback({
                type: 'success',
                text: `Created ${created.role} account for ${created.name} (${created.email}).`,
              })
            }
          />
        ) : null}
      </Modal>
    </AppShell>
  )
}

export default AdminStaffPage
