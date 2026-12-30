import { format } from 'date-fns'
import { Activity, Calendar, CheckCircle2, Palette } from 'lucide-react'

const COLOR_TOKENS = [
  { name: 'Primary Blue', token: 'bg-primary', hex: '#2563EB' },
  { name: 'Secondary Teal', token: 'bg-secondary', hex: '#14B8A6' },
  { name: 'Accent Blue', token: 'bg-accent', hex: '#0EA5E9' },
  { name: 'Background', token: 'bg-background', hex: '#F8FAFC' },
  { name: 'Surface', token: 'bg-surface', hex: '#FFFFFF' },
  { name: 'Dark Navy', token: 'bg-navy', hex: '#0F172A' },
  { name: 'Muted Text', token: 'bg-text-muted', hex: '#64748B' },
  { name: 'Border', token: 'bg-border', hex: '#E2E8F0' },
  { name: 'Success Green', token: 'bg-success', hex: '#22C55E' },
  { name: 'Warning Yellow', token: 'bg-warning', hex: '#F59E0B' },
  { name: 'Error Red', token: 'bg-error', hex: '#EF4444' },
  { name: 'Info Blue', token: 'bg-info', hex: '#3B82F6' },
]

const TODAY_LABEL = format(new Date(), 'EEEE, MMM d, yyyy')

function App() {

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-control bg-primary text-white">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight text-navy">
                MediQueue
              </h1>
              <p className="text-xs text-text-muted">
                Smart Clinic Appointment &amp; Queue Management
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-sm-token bg-secondary/10 px-3 py-1 text-xs font-semibold text-secondary">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Phase 1 · Day 1 Ready
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        <section className="rounded-section border border-border bg-surface p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Environment &amp; Design System Verification
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-navy sm:text-3xl">
                Foundation Setup Complete
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-text-muted">
                Vite + React (JavaScript only), Tailwind CSS v4 via{' '}
                <code className="font-mono text-xs text-navy">@tailwindcss/vite</code>,
                Lucide icons, and <code className="font-mono text-xs text-navy">date-fns</code>{' '}
                are active. Demo data &amp; role dashboards arrive across Days 2–5.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-control border border-border bg-background px-3.5 py-2 text-xs font-medium text-text-muted">
              <Calendar className="h-4 w-4 text-primary" />
              <span>{TODAY_LABEL}</span>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-card border border-border bg-background p-4">
              <p className="text-xs font-medium text-text-muted">Display Font</p>
              <p className="mt-1 font-display text-lg font-bold text-navy">
                Manrope Headings
              </p>
            </div>
            <div className="rounded-card border border-border bg-background p-4">
              <p className="text-xs font-medium text-text-muted">Body Font</p>
              <p className="mt-1 font-sans text-base font-medium text-text-primary">
                Inter UI Copy
              </p>
            </div>
            <div className="rounded-card border border-border bg-background p-4">
              <p className="text-xs font-medium text-text-muted">Monospace Token</p>
              <p className="mt-1 font-mono text-base font-semibold text-primary">
                TOK-014 · 09:30 AM
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-card border border-border bg-surface p-6 shadow-card">
          <div className="mb-4 flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            <h3 className="font-display text-lg font-bold text-navy">
              MediQueue Design Tokens
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {COLOR_TOKENS.map((item) => (
              <div
                key={item.name}
                className="flex items-center gap-3 rounded-control border border-border bg-background p-2.5"
              >
                <span
                  className={`h-8 w-8 shrink-0 rounded-sm-token border border-border ${item.token}`}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-text-primary">
                    {item.name}
                  </p>
                  <p className="font-mono text-[11px] text-text-muted">{item.hex}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
