import { useId, useState } from 'react'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../../context/useApp'
import {
  normalizeEmail,
  normalizePersonName,
  validateLoginInput,
  validatePatientRegistrationInput,
} from '../../utils/validation'
import { createAgeInputProps } from '../../utils/ageInput'
import {
  createEmailInputProps,
  createIndianMobileInputProps,
  createPersonNameInputProps,
} from '../../utils/formInputGuards'
import { Button, FormInput } from '../../components/common'
import Footer from '../../components/layout/Footer'

/**
 * Production Sign In & Patient Registration page (`/login`).
 */
function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    isLoading,
    currentUser,
    clinicSettings,
    authNotice,
    storageError,
    retryBootstrap,
    loginWithPassword,
    registerPatientAccount,
    logout,
    clearNotice,
  } = useApp()

  const genderId = useId()
  const loginPasswordId = useId()
  const regPasswordId = useId()
  const genderErrorId = useId()
  const [mode, setMode] = useState('login')
  const [showPassword, setShowPassword] = useState(false)

  // Sign-In state
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  // Patient Registration state
  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regAge, setRegAge] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regGender, setRegGender] = useState('')

  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const clinicName = clinicSettings?.clinicName?.trim() || 'MediQueue'
  const redirectedFrom = location.state?.from?.pathname

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const resolvePostLoginRoute = (user) => {
    const role = String(user?.role ?? 'PATIENT').toLowerCase()
    if (redirectedFrom && redirectedFrom.startsWith(`/${role}`)) {
      return redirectedFrom
    }
    return `/${role}`
  }

  const handleLoginSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setFormError('')
    setFieldErrors({})
    clearNotice('auth')

    const emailNormalized = normalizeEmail(loginEmail)
    const validation = validateLoginInput({
      email: emailNormalized,
      password: loginPassword,
    })
    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors)
      setFormError(validation.error)
      return
    }

    setSubmitting(true)
    try {
      const result = await loginWithPassword({
        email: emailNormalized,
        password: loginPassword,
      })
      if (!result.ok) {
        if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
          setFieldErrors(result.fieldErrors)
        }
        setFormError(result.error)
        return
      }
      navigate(resolvePostLoginRoute(result.data.user), { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  const handleRegisterSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setFormError('')
    setFieldErrors({})
    clearNotice('auth')

    const normalizedPayload = {
      name: normalizePersonName(regName),
      email: normalizeEmail(regEmail),
      password: regPassword,
      age: regAge,
      phone: regPhone.trim(),
      gender: regGender,
    }
    const validation = validatePatientRegistrationInput(normalizedPayload)
    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors)
      setFormError(validation.error)
      return
    }

    setSubmitting(true)
    try {
      const result = await registerPatientAccount({
        ...normalizedPayload,
        age: Number(regAge),
      })
      if (!result.ok) {
        if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
          setFieldErrors(result.fieldErrors)
        }
        setFormError(result.error)
        return
      }
      navigate('/patient', { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  const liveRegPhoneHint =
    regPhone.length > 0 && /^[0-5]/.test(regPhone)
      ? 'Mobile number must start with 6, 7, 8, or 9.'
      : ''

  return (
    <div className="flex min-h-screen flex-col justify-between bg-background bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.06),transparent_55%)] text-text-primary">
      <div>
        <header className="sticky top-0 z-30 border-b border-border/80 bg-surface/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
            <Link
              to="/"
              className="flex items-center gap-2.5 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-control bg-gradient-to-br from-primary via-accent to-secondary text-white shadow-sm shadow-primary/25">
                <Activity className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-bold text-navy">{clinicName}</span>
            </Link>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-control border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-background"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-lg space-y-6 px-4 py-10 sm:px-6">
          {isLoading && (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-card border border-border bg-surface px-4 py-3 text-sm text-text-muted shadow-card"
            >
              <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
              <span>Checking session status...</span>
            </div>
          )}

          {!isLoading && storageError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-error/30 bg-error/10 p-4 text-sm text-error"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Unable to connect to {clinicName} server</p>
                  <p className="mt-0.5 text-xs text-error/90">{storageError}</p>
                </div>
              </div>
              <Button variant="danger" size="sm" onClick={retryBootstrap}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            </div>
          )}

          {authNotice && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-card border border-warning/35 bg-warning/10 p-4 text-xs font-medium text-navy"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              <span>{authNotice}</span>
            </div>
          )}

          {redirectedFrom && !currentUser && !authNotice && (
            <p className="rounded-control border border-border bg-surface px-4 py-2.5 text-xs text-text-muted">
              Sign in before opening{' '}
              <code className="font-mono font-semibold text-navy">{redirectedFrom}</code>.
            </p>
          )}

          {currentUser && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-primary/25 bg-primary/5 px-5 py-4">
              <p className="text-sm text-navy">
                Signed in as <strong>{currentUser.name}</strong> (
                <span className="capitalize">{String(currentUser.role).toLowerCase()}</span>).
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(`/${String(currentUser.role).toLowerCase()}`)}
                >
                  Open Dashboard
                </Button>
                <Button variant="outline" size="sm" onClick={logout}>
                  Sign Out
                </Button>
              </div>
            </div>
          )}

          <div className="rounded-section border border-border bg-surface p-6 shadow-card sm:p-8 space-y-6">
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold text-navy">
                {mode === 'login' ? `Sign in to ${clinicName}` : 'Create Patient Account'}
              </h1>
              <p className="text-sm text-text-muted">
                {mode === 'login'
                  ? 'Access your patient portal, doctor queue, front desk, or clinic administration.'
                  : 'Register as a patient to search doctors, reserve clinic slots, and track queue tokens.'}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 gap-2 rounded-control border border-border bg-background p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login')
                  setFormError('')
                  setFieldErrors({})
                }}
                className={`rounded-sm-token px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-text-muted hover:text-navy'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register')
                  setFormError('')
                  setFieldErrors({})
                }}
                className={`rounded-sm-token px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-text-muted hover:text-navy'
                }`}
              >
                Create Patient Account
              </button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                <FormInput
                  label="Email Address"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  error={fieldErrors.email}
                  {...createEmailInputProps(loginEmail, (val) => {
                    setLoginEmail(val)
                    clearFieldError('email')
                  })}
                />

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor={loginPasswordId}
                      className="block text-sm font-medium text-text-primary"
                    >
                      Password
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
                    id={loginPasswordId}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value)
                      clearFieldError('password')
                    }}
                    error={fieldErrors.password}
                    required
                    placeholder="Enter your password"
                  />
                </div>

                {formError && Object.keys(fieldErrors).length === 0 && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-control border border-error/30 bg-error/10 px-3.5 py-2.5 text-xs font-medium text-error"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  loading={submitting}
                  disabled={Boolean(storageError) || submitting}
                  className="w-full"
                >
                  <span>Sign In</span>
                  <ArrowRight className="ml-1 inline h-4 w-4" aria-hidden="true" />
                </Button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} noValidate className="space-y-4">
                <FormInput
                  label="Full Name"
                  autoComplete="name"
                  required
                  placeholder="Your full name"
                  error={fieldErrors.name}
                  {...createPersonNameInputProps(regName, (val) => {
                    setRegName(val)
                    clearFieldError('name')
                  })}
                />

                <FormInput
                  label="Email Address"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  error={fieldErrors.email}
                  {...createEmailInputProps(regEmail, (val) => {
                    setRegEmail(val)
                    clearFieldError('email')
                  })}
                />

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor={regPasswordId}
                      className="block text-sm font-medium text-text-primary"
                    >
                      Password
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
                    id={regPasswordId}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={regPassword}
                    onChange={(e) => {
                      setRegPassword(e.target.value)
                      clearFieldError('password')
                    }}
                    error={fieldErrors.password}
                    required
                    placeholder="Create a strong password"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <FormInput
                    label="Age"
                    required
                    placeholder="Enter your age"
                    error={fieldErrors.age}
                    {...createAgeInputProps(regAge, (val) => {
                      setRegAge(val)
                      clearFieldError('age')
                    })}
                  />
                  <div className="sm:col-span-2">
                    <FormInput
                      label="Mobile Number (10 digits)"
                      autoComplete="tel-national"
                      required
                      placeholder="10-digit Indian mobile"
                      error={fieldErrors.phone || liveRegPhoneHint}
                      {...createIndianMobileInputProps(regPhone, (val) => {
                        setRegPhone(val)
                        clearFieldError('phone')
                      })}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor={genderId}
                    className="block text-sm font-medium text-text-primary"
                  >
                    Gender <span className="text-error">*</span>
                  </label>
                  <select
                    id={genderId}
                    value={regGender}
                    onChange={(e) => {
                      setRegGender(e.target.value)
                      clearFieldError('gender')
                    }}
                    required
                    aria-invalid={Boolean(fieldErrors.gender)}
                    aria-describedby={fieldErrors.gender ? genderErrorId : undefined}
                    className={`w-full rounded-control border bg-surface px-3.5 py-2.5 text-sm text-text-primary focus:outline-none focus:ring-2 ${
                      fieldErrors.gender
                        ? 'border-error focus:border-error focus:ring-error/25'
                        : 'border-border focus:border-primary focus:ring-primary/25'
                    }`}
                  >
                    <option value="" disabled>
                      Select gender
                    </option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                  {fieldErrors.gender && (
                    <p
                      id={genderErrorId}
                      role="alert"
                      className="text-xs font-medium text-error"
                    >
                      {fieldErrors.gender}
                    </p>
                  )}
                </div>

                {formError && Object.keys(fieldErrors).length === 0 && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-control border border-error/30 bg-error/10 px-3.5 py-2.5 text-xs font-medium text-error"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  loading={submitting}
                  disabled={Boolean(storageError) || submitting}
                  className="w-full"
                >
                  <span>Create Patient Account</span>
                  <ArrowRight className="ml-1 inline h-4 w-4" aria-hidden="true" />
                </Button>
              </form>
            )}

            <div className="flex items-start gap-2.5 rounded-control border border-border bg-background p-3.5 text-xs text-text-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
              <span>
                Staff credentials for Doctors, Receptionists, and Administrators are
                provisioned by your Clinic Administrator.
              </span>
            </div>
          </div>
        </main>
      </div>

      <Footer />
    </div>
  )
}

export default LoginPage
