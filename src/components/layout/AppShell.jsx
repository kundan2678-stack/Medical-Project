import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Building2,
  CalendarCheck,
  CheckCheck,
  ClipboardList,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Stethoscope,
  UserCog,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '../../context/useApp'
import useLocalStorage from '../../hooks/useLocalStorage'
import { focusInitialElement, handleFocusTrapTabKey } from '../../utils/focusTrap'
import { Button } from '../common'
import Footer from './Footer'

const ROLE_NAV_ITEMS = {
  PATIENT: [
    { label: 'Patient Dashboard', to: '/patient', end: true, icon: LayoutDashboard },
    { label: 'Find Doctors', to: '/patient/doctors', icon: Stethoscope },
    { label: 'My Appointments', to: '/patient/appointments', icon: CalendarCheck },
  ],
  DOCTOR: [
    { label: 'Doctor Dashboard', to: '/doctor', end: true, icon: LayoutDashboard },
    { label: "Today's Schedule", to: '/doctor/schedule', icon: CalendarCheck },
    { label: 'Waiting Patients', to: '/doctor/queue', icon: Users },
  ],
  RECEPTIONIST: [
    { label: 'Reception Dashboard', to: '/receptionist', end: true, icon: LayoutDashboard },
    { label: 'Clinic Queue', to: '/receptionist/queue', icon: ClipboardList },
    { label: 'Walk-In Check-In', to: '/receptionist/walk-in', icon: Users },
  ],
  ADMIN: [
    { label: 'Admin Dashboard', to: '/admin', end: true, icon: LayoutDashboard },
    { label: 'Manage Doctors', to: '/admin/doctors', icon: Stethoscope },
    { label: 'Departments', to: '/admin/departments', icon: Building2 },
    { label: 'Staff Accounts', to: '/admin/staff', icon: UserCog },
    { label: 'Clinic Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Clinic Settings', to: '/admin/settings', icon: Settings },
  ],
}

const ROLE_LABELS = {
  PATIENT: 'Patient',
  DOCTOR: 'Doctor',
  RECEPTIONIST: 'Receptionist',
  ADMIN: 'Administrator',
}

/**
 * Authenticated role workspace shell with collapsible dark-navy sidebar,
 * notification drawer, mobile drawer, and dynamic clinic footer.
 */
function AppShell({ title, children }) {
  const navigate = useNavigate()
  const {
    currentUser,
    clinicSettings,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    logout,
    retryBootstrap,
    storageWarning,
    storageError,
    clearNotice,
  } = useApp()

  const [sidebarCollapsed, setSidebarCollapsed] = useLocalStorage(
    'mediqueue:ui:sidebar_collapsed',
    false
  )
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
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

  const role = String(currentUser?.role ?? 'PATIENT').toUpperCase()
  const navItems = ROLE_NAV_ITEMS[role] ?? ROLE_NAV_ITEMS.PATIENT
  const roleLabel = ROLE_LABELS[role] ?? 'Account'
  const clinicName = clinicSettings?.clinicName?.trim() || 'MediQueue'

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  )

  const handleSignOut = async () => {
    await logout()
    navigate('/login')
  }

  const renderNavList = (isCollapsed) => (
    <nav aria-label="Role navigation" className="flex-1 space-y-1.5 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon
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
              <span className="truncate font-display text-lg font-bold tracking-tight text-white">
                {clinicName}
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

        <div className="space-y-1.5 border-t border-slate-800 p-3">
          <Link
            to="/"
            className={`flex items-center gap-3 rounded-control px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
            title={sidebarCollapsed ? 'Public Landing Page' : undefined}
          >
            <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span>Clinic Home</span>}
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className={`flex w-full items-center gap-3 rounded-control px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
            title={sidebarCollapsed ? 'Sign Out' : undefined}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="presentation">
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
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-primary text-white">
                  <Activity className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="truncate font-display text-lg font-bold text-white">
                  {clinicName}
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
                <p className="mt-0.5 font-medium text-secondary">{roleLabel}</p>
              </div>
            )}

            {renderNavList(false)}

            <div className="space-y-1.5 border-t border-slate-800 p-3">
              <Link
                to="/"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex items-center gap-3 rounded-control px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Clinic Home</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false)
                  handleSignOut()
                }}
                className="flex w-full items-center gap-3 rounded-control px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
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
                <p className="truncate text-xs text-text-muted">{clinicName}</p>
              </div>
            </div>

            <div className="relative flex flex-wrap items-center gap-2.5">
              {currentUser && (
                <div className="hidden items-center gap-2 rounded-control border border-border bg-background px-3 py-1.5 text-xs sm:flex">
                  <span className="font-semibold text-navy">{currentUser.name}</span>
                  <span className="rounded-sm-token bg-primary/10 px-2 py-0.5 font-semibold text-primary">
                    {roleLabel}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-expanded={notifOpen}
                aria-label={`In-app notifications (${unreadCount} unread)`}
                className="relative inline-flex items-center justify-center rounded-control border border-border bg-surface p-2 text-navy hover:bg-background cursor-pointer"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </Button>

              {notifOpen && (
                <div
                  role="region"
                  aria-label="In-App Notifications"
                  className="absolute right-0 top-12 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-card border border-border bg-surface shadow-xl"
                >
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <div>
                      <p className="font-display text-sm font-bold text-navy">
                        In-App Notifications
                      </p>
                      <p className="text-[11px] text-text-muted">
                        {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="inline-flex items-center gap-1 rounded-sm-token px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/10 cursor-pointer"
                        >
                          <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Mark all read</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        aria-label="Close notifications"
                        className="rounded-sm-token p-1 text-text-muted hover:bg-background cursor-pointer"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="max-h-72 divide-y divide-border overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-text-muted">
                        No in-app notifications yet.
                      </p>
                    ) : (
                      notifications.map((item) => (
                        <div
                          key={item.id}
                          className={`space-y-1 px-4 py-3 text-xs ${
                            item.isRead ? 'bg-surface text-text-muted' : 'bg-primary/5 text-navy'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold">{item.title}</p>
                            {!item.isRead && (
                              <button
                                type="button"
                                onClick={() => markNotificationRead(item.id)}
                                className="shrink-0 font-semibold text-primary hover:underline cursor-pointer"
                              >
                                Mark read
                              </button>
                            )}
                          </div>
                          <p className="leading-relaxed text-text-muted">{item.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex flex-1 flex-col justify-between p-4 sm:p-6">
          <div className="space-y-5">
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
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                    aria-hidden="true"
                  />
                  <span>{storageWarning}</span>
                </div>
                <button
                  type="button"
                  onClick={() => clearNotice('warning')}
                  aria-label="Dismiss warning"
                  className="rounded-sm-token p-1 hover:bg-warning/15 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {children}
          </div>

          <Footer compact />
        </main>
      </div>
    </div>
  )
}

export default AppShell
