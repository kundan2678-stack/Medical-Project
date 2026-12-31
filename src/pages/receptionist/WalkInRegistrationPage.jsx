import { useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, CheckCircle2, Ticket, UserPlus } from 'lucide-react'
import { useApp } from '../../context/useApp'
import useCurrentDate from '../../hooks/useCurrentDate'
import { validateWalkInInput } from '../../utils/validation'
import { Button, FormInput } from '../../components/common'
import AppShell from '../../components/layout/AppShell'

/**
 * Receptionist Walk-In Patient Registration & Instant Token Assignment page (`/receptionist/walk-in`).
 */
function WalkInRegistrationPage() {
  const { doctors, schedules, registerWalkIn } = useApp()
  const todayIso = useCurrentDate()
  const genderId = useId()
  const doctorSelectId = useId()

  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [phone, setPhone] = useState('')
  const [gender, setGender] = useState('Female')
  const [doctorId, setDoctorId] = useState('')
  const [formError, setFormError] = useState('')
  const [createdResult, setCreatedResult] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const closedDoctorIdsToday = useMemo(() => {
    const closed = new Set()
    schedules.forEach((sched) => {
      if (
        sched.date === todayIso &&
        Array.isArray(sched.availableSlots) &&
        sched.availableSlots.length === 0
      ) {
        closed.add(sched.doctorId)
      }
    })
    return closed
  }, [schedules, todayIso])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
    setCreatedResult(null)

    const validation = validateWalkInInput({ name, age, phone, gender, doctorId })
    if (!validation.ok) {
      setFormError(validation.error)
      return
    }

    setSubmitting(true)
    try {
      const result = await registerWalkIn({ name, age, phone, gender, doctorId })

      if (!result.ok) {
        setFormError(result.error)
        return
      }

      setCreatedResult(result.data)
      setName('')
      setAge('')
      setPhone('')
      setDoctorId('')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppShell title="Walk-In Registration">
      <section className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-card border border-border bg-surface p-6 shadow-card space-y-1">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-secondary" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-navy">
              Register Fictional Walk-In Patient
            </h2>
          </div>
          <p className="text-sm text-text-muted">
            Creates a fictional walk-in patient record, adds a today&apos;s{' '}
            <strong>Waiting</strong> visit, and assigns the next sequential daily token.
            Unavailable or closed-today doctors are rejected automatically.
          </p>
        </div>

        {createdResult && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-success/35 bg-success/10 p-4 text-sm text-navy"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  Walk-in registered: {createdResult.patient.name}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-text-muted">
                  <Ticket className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>
                    Assigned Token:{' '}
                    <strong className="font-mono text-primary">
                      {createdResult.token.tokenNumber}
                    </strong>{' '}
                    (Status: Waiting)
                  </span>
                </p>
              </div>
            </div>
            <Link
              to="/receptionist/queue"
              className="rounded-control bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary/90"
            >
              Open Clinic Queue
            </Link>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-card border border-border bg-surface p-6 shadow-card space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              label="Full Name (Fictional)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="e.g., Alex Mercer"
            />
            <FormInput
              label="Age"
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              required
              placeholder="e.g., 32"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              label="Demo Phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              placeholder="e.g., 555-0188"
            />

            <div className="space-y-1.5">
              <label
                htmlFor={genderId}
                className="block text-sm font-medium text-text-primary"
              >
                Gender <span className="text-error">*</span>
              </label>
              <select
                id={genderId}
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full rounded-control border border-border bg-surface px-3.5 py-2.5 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={doctorSelectId}
              className="block text-sm font-medium text-text-primary"
            >
              Assign Doctor <span className="text-error">*</span>
            </label>
            <select
              id={doctorSelectId}
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              className="w-full rounded-control border border-border bg-surface px-3.5 py-2.5 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            >
              <option value="">Select a doctor for today...</option>
              {doctors.map((doc) => {
                const isClosedToday = closedDoctorIdsToday.has(doc.id)
                const statusTag = !doc.available
                  ? ' — Unavailable'
                  : isClosedToday
                    ? ' — Closed Today'
                    : ''
                return (
                  <option key={doc.id} value={doc.id}>
                    {doc.name} ({doc.specialty}){statusTag}
                  </option>
                )
              })}
            </select>
            <p className="text-xs text-text-muted">
              Selecting an Unavailable or Closed Today doctor will show a clear
              validation error rather than creating a walk-in.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-control border border-error/30 bg-error/10 px-3.5 py-2.5 text-xs font-medium text-error"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
            <Link
              to="/receptionist/queue"
              className="rounded-control border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-background"
            >
              Back to Queue
            </Link>
            <Button type="submit" variant="primary" loading={submitting}>
              Register Walk-In &amp; Issue Token
            </Button>
          </div>
        </form>
      </section>
    </AppShell>
  )
}

export default WalkInRegistrationPage
