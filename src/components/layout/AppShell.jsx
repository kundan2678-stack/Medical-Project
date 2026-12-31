import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  ShieldAlert,
  Stethoscope,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '../../context/useApp'
import useLocalStorage from '../../hooks/useLocalStorage'
import { focusInitialElement, handleFocusTrapTabKey } from '../../utils/focusTrap'
import { Button, Modal } from '../common'

const ROLE_NAV_ITEMS = {
  patient: [
    { label: 'Patient Dashboard', to: '/patient', end: true, icon: LayoutDashboard },
    { label: 'Find Doctors', to: '/patient/doctors', icon: Stethoscope },
    { label: 'My Appointments', to: '/patient/appointments', icon: CalendarCheck },
  ],
  doctor: [
    { label: 'Doctor Dashboard', to: '/doctor', end: true, icon: LayoutDashboard },
    { label: "Today's Schedule", to: '/doctor/schedule', icon: CalendarCheck },
    { label: 'Waiting Patients', to: '/doctor/queue', icon: Users },
  ],
  receptionist: [
    { label: 'Reception Dashboard', to: '/receptionist', end: true, icon: LayoutDashboard },
    { label: 'Clinic Queue', to: '/receptionist/queue', icon: ClipboardList },
    { label: 'Walk-In Check-In', to: '/receptionist/walk-in', icon: Users },
  ],
  admin: [
    { label: 'Admin Dashboard', to: '/admin', end: true, icon: LayoutDashboard },
    { label: 'Manage Doctors', to: '/admin/doctors', icon: Stethoscope },
    { label: 'Departments', to: '/admin/departments', icon: Building2 },
    { label: 'Clinic Analytics', to: '/admin/analytics', icon: BarChart3 },
  ],
}

const ROLE_LABELS = {
  patient: 'Patient',
  doctor: 'Doctor',
  receptionist: 'Receptionist',
  admin: 'Administrator',
}

/**
 * Role dashboard shell with dark-navy collapsible sidebar, white top bar,
 * mobile navigation drawer, demo-only notice, and Modal-confirmed Reset Demo Data.
 */
function AppShell({ title, children }) {
  const navigate = useNavigate()
  const {
    currentUser,
    logout,
    resetDemoData,
    retryBootstrap,
    resetMessage,
    storageWarning,
    storageError,
    clearNotice,
  } = useApp()

  const [sidebarCollapsed, setSidebarCollapsed] = useLocalStorage(
    'mediqueue:ui:sidebar_collapsed',
    false
  )
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [resetModalOpen, setResetModalOpen] = useState(false)
  const [resetting, setResetting] = useState(false)
  const mobileDrawerRef = useRef(null)
  const mobileMenuTriggerRef = useRef(null)

  useEffect(() => {
    if (!mobileDrawerOpen) return undefined

    const triggerElement = mobileMenuTriggerRef.current
    const previousActiveElement =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : triggerElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    focusInitialElement(mobileDrawerRef.current)

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setMobileDrawerOpen(false)
        return
      }
      handleFocusTrapTabKey(event, mobileDrawerRef.current)
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      const restoreTarget =
        previousActiveElement && previousActiveElement.isConnected
          ? previousActiveElement
          : triggerElement
      if (restoreTarget && restoreTarget.isConnected) {
        restoreTarget.focus()
      }
    }
  }, [mobileDrawerOpen])

  const role = currentUser?.role ?? 'patient'
  const navItems = ROLE_NAV_ITEMS[role] ?? ROLE_NAV_ITEMS.patient
  const roleLabel = ROLE_LABELS[role] ?? 'Demo User'

  const handleSwitchRole = () => {
    logout()
    navigate('/login')
  }

  const handleConfirmReset = async () => {
    setResetting(true)
    try {
      await resetDemoData()
    } finally {
      setResetting(false)
      setResetModalOpen(false)
    }
  }

  const renderNavList = (isCollapsed) => (
    <nav aria-label="Role navigation" className="flex-1 space-y-1.5 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon
        if (item.to) {
          return (
            <NavLink
              key={item.label}
              to={item.to}
              end={Boolean(item.end)}
              onClick={() => setMobileDrawerOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                } ${isCollapsed ? 'justify-center' : ''}`
              }
              title={isCollapsed ? item.label : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          )
        }

        return (
          <button
            key={item.label}
            type="button"
            disabled
            aria-disabled="true"
            title={isCollapsed ? `${item.label} (${item.phase})` : undefined}
            className={`flex w-full items-center justify-between gap-2 rounded-control px-3 py-2.5 text-left text-sm font-medium text-slate-400/80 opacity-75 cursor-not-allowed ${
              isCollapsed ? 'justify-center' : ''
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </span>
            {!isCollapsed && item.phase && (
              <span className="rounded-sm-token bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                {item.phase}
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )

  return (
    <div className="flex min-h-screen bg-background text-text-primary">
      {/* Desktop Dark Navy Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-slate-800 bg-navy text-slate-100 transition-all duration-200 lg:flex ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div
          className={`flex items-center border-b border-slate-800 px-4 py-4 ${
            sidebarCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-primary text-white">
              <Activity className="h-5 w-5" aria-hidden="true" />
            </span>
            {!sidebarCollapsed && (
              <span className="font-display text-lg font-bold tracking-tight text-white">
                MediQueue
              </span>
            )}
          </Link>

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              className="rounded-sm-token p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="flex justify-center border-b border-slate-800 py-2">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              className="rounded-sm-token p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {renderNavList(sidebarCollapsed)}

        <div className="border-t border-slate-800 p-3 space-y-1.5">
          <Link
            to="/"
            className={`flex items-center gap-3 rounded-control px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
            title={sidebarCollapsed ? 'Public Landing Page' : undefined}
          >
            <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span>Public Landing</span>}
          </Link>
          <button
            type="button"
            onClick={handleSwitchRole}
            className={`flex w-full items-center gap-3 rounded-control px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
            title={sidebarCollapsed ? 'Switch Role' : undefined}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span>Switch Role</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="presentation"
        >
          <div
            className="fixed inset-0 bg-navy/60"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside
            ref={mobileDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            tabIndex={-1}
            className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-navy text-slate-100 shadow-xl focus:outline-none"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-control bg-primary text-white">
                  <Activity className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-display text-lg font-bold text-white">
                  MediQueue
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation drawer"
                className="rounded-sm-token p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {currentUser && (
              <div className="border-b border-slate-800 px-4 py-3 text-xs">
                <p className="truncate font-semibold text-white">{currentUser.name}</p>
                <p className="mt-0.5 text-secondary font-medium">{roleLabel} (Demo)</p>
              </div>
            )}

            {renderNavList(false)}

            <div className="border-t border-slate-800 p-3 space-y-1.5">
              <Link
                to="/"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex items-center gap-3 rounded-control px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Public Landing</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false)
                  handleSwitchRole()
                }}
                className="flex w-full items-center gap-3 rounded-control px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Switch Role</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                ref={mobileMenuTriggerRef}
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileDrawerOpen}
                className="inline-flex items-center justify-center rounded-control border border-border p-2 text-navy hover:bg-background lg:hidden cursor-pointer"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg font-bold text-navy sm:text-xl">
                  {title}
                </h1>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-sm-token bg-warning/10 px-2 py-0.5 text-[11px] font-semibold text-warning">
                    <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                    Demo Mode — Not Real Auth
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {currentUser && (
                <div className="hidden items-center gap-2 rounded-control border border-border bg-background px-3 py-1.5 text-xs sm:flex">
                  <span className="font-semibold text-navy">{currentUser.name}</span>
                  <span className="rounded-sm-token bg-primary/10 px-2 py-0.5 font-semibold text-primary">
                    {roleLabel}
                  </span>
                </div>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={() => setResetModalOpen(true)}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Demo Data</span>
              </Button>

              <Button variant="ghost" size="sm" onClick={handleSwitchRole}>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Switch Role</span>
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 space-y-5 p-4 sm:p-6">
          {storageError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-error/30 bg-error/10 px-4 py-3 text-sm text-error"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{storageError}</span>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={retryBootstrap}>
                  Retry
                </Button>
                <button
                  type="button"
                  onClick={() => clearNotice('error')}
                  aria-label="Dismiss error"
                  className="rounded-sm-token p-1 hover:bg-error/15 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {storageWarning && (
            <div
              role="status"
              className="flex items-start justify-between gap-3 rounded-card border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-navy"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                <span>{storageWarning}</span>
              </div>
              <button
                type="button"
                onClick={() => clearNotice('warning')}
                aria-label="Dismiss storage warning"
                className="rounded-sm-token p-1 hover:bg-warning/15 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {resetMessage && (
            <div
              role="status"
              className="flex items-start justify-between gap-3 rounded-card border border-success/30 bg-success/10 px-4 py-3 text-sm text-navy"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                <span>{resetMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => clearNotice('reset')}
                aria-label="Dismiss reset notice"
                className="rounded-sm-token p-1 hover:bg-success/15 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {children}
        </main>
      </div>

      <Modal
        isOpen={resetModalOpen}
        onClose={() => !resetting && setResetModalOpen(false)}
        title="Reset Demo Data?"
        footer={
          <>
            <Button
              variant="outline"
              disabled={resetting}
              onClick={() => setResetModalOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="danger" loading={resetting} onClick={handleConfirmReset}>
              Confirm Reset
            </Button>
          </>
        }
      >
        <p className="leading-relaxed text-text-muted">
          This will replace any changes stored in the demo database with MediQueue&apos;s
          original fictional demonstration dataset. Your active demo role stays signed in
          if it exists in the default dataset.
        </p>
      </Modal>
    </div>
  )
}

export default AppShell
