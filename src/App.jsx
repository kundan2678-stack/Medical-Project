import { useState } from 'react'
import {
  Activity,
  CalendarCheck,
  Clock,
  SearchX,
  Stethoscope,
  Users,
} from 'lucide-react'
import {
  Button,
  DashboardCard,
  EmptyState,
  FormInput,
  Modal,
  SearchBar,
  StatusBadge,
} from './components/common'

const DEMO_QUEUE_ITEMS = [
  { id: 'TOK-101', patient: 'Priya Nair', doctor: 'Dr. Aarav Mehta', status: 'IN_CONSULTATION' },
  { id: 'TOK-102', patient: 'Liam Carter', doctor: 'Dr. Elena Vance', status: 'CALLED' },
  { id: 'TOK-103', patient: 'Maya Lin', doctor: 'Dr. Aarav Mehta', status: 'WAITING' },
  { id: 'TOK-104', patient: 'Noah Brooks', doctor: 'Dr. Omar Farooq', status: 'BOOKED' },
  { id: 'TOK-105', patient: 'Sofia Alvarez', doctor: 'Dr. Elena Vance', status: 'COMPLETED' },
  { id: 'TOK-106', patient: 'Ethan Ross', doctor: 'Dr. Omar Farooq', status: 'CANCELLED' },
]

function App() {
  const [isLoading, setIsLoading] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [patientName, setPatientName] = useState('')
  const [email, setEmail] = useState('patient@demo.mediqueue.local')
  const [forceError, setForceError] = useState(false)

  const filteredItems = DEMO_QUEUE_ITEMS.filter((item) => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return true
    return (
      item.patient.toLowerCase().includes(q) ||
      item.doctor.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q)
    )
  })

  const emailError =
    forceError || (email.length > 0 && !email.includes('@'))
      ? 'Please enter a valid demo email address (must include @).'
      : ''

  const nameError =
    forceError && !patientName.trim() ? 'Patient full name is required.' : ''

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-control bg-primary text-white">
              <Activity className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-navy">
                MediQueue — Day 2 Component Playground
              </h1>
              <p className="text-xs text-text-muted">
                Interactive preview of reusable common UI primitives (fictional demo data)
              </p>
            </div>
          </div>

          <Button variant="primary" onClick={() => setIsModalOpen(true)}>
            Open Test Modal
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-8">
        {/* DashboardCard */}
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-navy">
            1. DashboardCard
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <DashboardCard
              title="Today's Appointments"
              value={18}
              icon={CalendarCheck}
              trend="+12%"
              description="vs yesterday"
              color="primary"
            />
            <DashboardCard
              title="Active Doctors"
              value={6}
              icon={Stethoscope}
              trend="5 Online"
              description="across 5 departments"
              color="secondary"
            />
            <DashboardCard
              title="Waiting Queue"
              value={4}
              icon={Clock}
              trend="~10 min"
              description="avg wait time"
              color="warning"
            />
            <DashboardCard
              title="Registered Patients"
              value={142}
              icon={Users}
              description="fictional demo records"
              color="info"
            />
          </div>
        </section>

        {/* Button Variants */}
        <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-navy">
              2. Button Variants, Sizes &amp; Loading State
            </h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsLoading((prev) => !prev)}
            >
              {isLoading ? 'Stop Loading State' : 'Test Loading State'}
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" loading={isLoading}>
              Primary Action
            </Button>
            <Button variant="secondary" loading={isLoading}>
              Secondary Teal
            </Button>
            <Button variant="outline">Outline</Button>
            <Button variant="danger">Cancel / Danger</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="primary" disabled>
              Disabled
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <Button size="sm">Small Button</Button>
            <Button size="md">Medium Button</Button>
            <Button size="lg">Large Button</Button>
          </div>
        </section>

        {/* StatusBadge */}
        <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
          <h2 className="font-display text-lg font-bold text-navy">
            3. StatusBadge (All Appointment &amp; Availability States)
          </h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge status="BOOKED" />
            <StatusBadge status="WAITING" />
            <StatusBadge status="CALLED" />
            <StatusBadge status="IN_CONSULTATION" />
            <StatusBadge status="COMPLETED" />
            <StatusBadge status="CANCELLED" />
            <StatusBadge status="ACTIVE" size="sm" />
            <StatusBadge status="INACTIVE" size="sm" />
            <StatusBadge status="CUSTOM_FALLBACK" size="sm" />
          </div>
        </section>

        {/* SearchBar + EmptyState + FormInput */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
            <h2 className="font-display text-lg font-bold text-navy">
              4. SearchBar &amp; EmptyState
            </h2>
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search token, patient, or doctor (try 'xyz' for empty state)..."
              ariaLabel="Search demo queue items"
            />

            {filteredItems.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No matching queue entries"
                description={`Nothing matched "${searchQuery}". Try clearing your search filter.`}
                actionLabel="Clear search"
                onAction={() => setSearchQuery('')}
              />
            ) : (
              <ul className="divide-y divide-border rounded-control border border-border">
                {filteredItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                  >
                    <div>
                      <span className="font-mono text-xs font-semibold text-primary">
                        {item.id}
                      </span>{' '}
                      <span className="font-medium text-navy">{item.patient}</span>
                      <p className="text-xs text-text-muted">{item.doctor}</p>
                    </div>
                    <StatusBadge status={item.status} size="sm" />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-card border border-border bg-surface p-6 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-navy">
                5. FormInput &amp; Validation States
              </h2>
              <Button
                variant={forceError ? 'danger' : 'outline'}
                size="sm"
                onClick={() => setForceError((prev) => !prev)}
              >
                {forceError ? 'Clear Simulated Errors' : 'Simulate Form Errors'}
              </Button>
            </div>

            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault()
                setIsModalOpen(true)
              }}
            >
              <FormInput
                label="Patient Full Name"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                required
                placeholder="e.g., Priya Nair (fictional)"
                error={nameError}
              />
              <FormInput
                label="Demo Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="name@demo.mediqueue.local"
                error={emailError}
              />
              <div className="flex justify-end">
                <Button type="submit" variant="primary">
                  Preview Submit Modal
                </Button>
              </div>
            </form>
          </section>
        </div>
      </main>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Reusable Modal Preview"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => setIsModalOpen(false)}>
              Confirm Action
            </Button>
          </>
        }
      >
        <p className="text-text-muted">
          This accessible dialog (<code className="font-mono text-xs">role="dialog"</code>)
          closes when you click <strong>Cancel</strong>, press <strong>Escape</strong>, or
          click the backdrop. On Day 4, this exact component will confirm{' '}
          <strong>Reset Demo Data</strong>.
        </p>
      </Modal>
    </div>
  )
}

export default App
