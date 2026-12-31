import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { useApp } from '../../context/useApp'
import { Button } from '../../components/common'

const ROLE_CARDS = [
  {
    role: 'patient',
    title: 'Patient',
    persona: 'Priya Nair',
    email: 'priya.nair@demo.mediqueue.local',
    description:
      'View upcoming appointments, check queue token progress, and manage clinic visits.',
    icon: UserRound,
    badgeClass: 'bg-primary/10 text-primary',
  },
  {
    role: 'doctor',
    title: 'Doctor',
    persona: 'Dr. Aarav Mehta',
    email: 'aarav.mehta@demo.mediqueue.local',
    description:
      'Review today’s clinic schedule, monitor waiting patients, and track completed visits.',
    icon: Stethoscope,
    badgeClass: 'bg-secondary/10 text-secondary',
  },
  {
    role: 'receptionist',
    title: 'Receptionist',
    persona: 'Samira Khan',
    email: 'samira.khan@demo.mediqueue.local',
    description:
      'Check in arrived patients, monitor active queue tokens, and handle daily clinic flow.',
    icon: ClipboardList,
    badgeClass: 'bg-accent/10 text-accent',
  },
  {
    role: 'admin',
    title: 'Administrator',
    persona: 'Jordan Brooks',
    email: 'jordan.brooks@demo.mediqueue.local',
    description:
      'Monitor overall clinic capacity, active doctors, departments, and appointment totals.',
    icon: ShieldCheck,
    badgeClass: 'bg-info/10 text-info',
  },
]

/**
 * Fictional demo role selection page (not real authentication).
 */
function DemoLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    isLoading,
    currentUser,
    storageError,
    retryBootstrap,
    loginAsRole,
    logout,
  } = useApp()

  const redirectedFrom = location.state?.from?.pathname

  const handleSelectRole = (role) => {
    const selected = loginAsRole(role)
    if (selected) {
      navigate(`/${selected.role}`)
    }
  }

  return (
    <div className="min-h-screen bg-background bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.06),transparent_55%)] text-text-primary">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-control bg-gradient-to-br from-primary via-accent to-secondary text-white shadow-sm shadow-primary/25">
              <Activity className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold text-navy">MediQueue</span>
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

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
        <div className="rounded-card border border-warning/35 bg-warning/10 p-4 text-sm text-navy">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
            <div>
              <p className="font-display font-bold">Demo only — not real auth</p>
              <p className="mt-0.5 text-xs leading-relaxed text-text-primary/80">
                Select any pre-configured fictional role below to explore MediQueue.
                No passwords are verified, and clinic data is persisted on your local
                Express + MongoDB demo backend.
              </p>
            </div>
          </div>
        </div>

        {isLoading && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-card border border-border bg-surface px-4 py-3 text-sm text-text-muted shadow-card"
          >
            <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
            <span>Loading clinic roles from MediQueue API...</span>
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
                <p className="font-semibold">Unable to connect to MediQueue backend</p>
                <p className="mt-0.5 text-xs text-error/90">{storageError}</p>
              </div>
            </div>
            <Button variant="danger" size="sm" onClick={retryBootstrap}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          </div>
        )}

        {redirectedFrom && !currentUser && (
          <p className="rounded-control border border-border bg-surface px-4 py-2.5 text-xs text-text-muted">
            Choose a demo role below before opening{' '}
            <code className="font-mono font-semibold text-navy">{redirectedFrom}</code>.
          </p>
        )}

        {currentUser && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-primary/25 bg-primary/5 px-5 py-4">
            <p className="text-sm text-navy">
              Currently signed in as <strong>{currentUser.name}</strong> (
              <span className="capitalize">{currentUser.role}</span>).
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate(`/${currentUser.role}`)}
              >
                Continue to Dashboard
              </Button>
              <Button variant="outline" size="sm" onClick={logout}>
                Sign Out
              </Button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold text-navy sm:text-3xl">
            Choose a Demo Clinic Role
          </h1>
          <p className="text-sm text-text-muted">
            Each role opens its own navigation shell and dashboard metrics.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {ROLE_CARDS.map((card) => {
            const Icon = card.icon
            return (
              <article
                key={card.role}
                className="flex flex-col justify-between rounded-card border border-border bg-surface p-6 shadow-card transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-control ${card.badgeClass}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-sm-token border border-border bg-background px-2.5 py-0.5 text-xs font-semibold text-text-muted">
                      Demo Role
                    </span>
                  </div>

                  <h2 className="mt-4 font-display text-lg font-bold text-navy">
                    {card.title}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-primary">
                    {card.persona} · <span className="font-mono">{card.email}</span>
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-text-muted">
                    {card.description}
                  </p>
                </div>

                <div className="mt-5 border-t border-border pt-4">
                  <Button
                    variant="primary"
                    disabled={isLoading || Boolean(storageError)}
                    onClick={() => handleSelectRole(card.role)}
                    className="w-full"
                  >
                    <span>Enter as {card.title}</span>
                    <ArrowRight className="ml-1 inline h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      </main>
    </div>
  )
}

export default DemoLoginPage
