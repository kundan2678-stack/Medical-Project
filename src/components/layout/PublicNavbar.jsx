import { useState } from 'react'
import { Activity, Menu, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/useApp'
import { Button } from '../common'

const NAV_LINKS = [
  { label: 'Doctors', href: '#doctors-preview' },
  { label: 'Services', href: '#services' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Why MediQueue', href: '#why-mediqueue' },
]

/**
 * Sticky frosted public top navigation bar with responsive mobile menu.
 */
function PublicNavbar({ onLoginClick }) {
  const { clinicSettings, currentUser } = useApp()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const clinicName = clinicSettings?.clinicName?.trim() || 'MediQueue'
  const dashboardPath = currentUser
    ? `/${String(currentUser.role).toLowerCase()}`
    : null

  const handlePrimaryClick = () => {
    setMobileMenuOpen(false)
    onLoginClick?.()
  }

  return (
    <header className="pointer-events-none sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <div className="pointer-events-auto mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-section border border-border/80 bg-surface/85 px-4 py-2.5 shadow-[0_8px_30px_rgba(15,23,42,0.06)] backdrop-blur-md sm:px-5">
        <a
          href="#top"
          className="flex items-center gap-2.5 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-control bg-gradient-to-br from-primary via-accent to-secondary text-white shadow-sm shadow-primary/25">
            <Activity className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-navy">
            {clinicName}
          </span>
        </a>

        <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-sm-token px-1.5 py-1 text-sm font-medium text-text-muted transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center md:flex">
          {dashboardPath ? (
            <Link
              to={dashboardPath}
              className="inline-flex items-center justify-center rounded-control bg-gradient-to-r from-primary to-blue-700 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm shadow-primary/25 transition-colors hover:from-primary/95 hover:to-blue-800"
            >
              Open Dashboard
            </Link>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={handlePrimaryClick}
              className="bg-gradient-to-r from-primary to-blue-700 shadow-sm shadow-primary/25 hover:from-primary/95 hover:to-blue-800"
            >
              Sign In
            </Button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="public-mobile-nav"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex items-center justify-center rounded-control border border-border bg-surface p-2 text-navy hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 md:hidden cursor-pointer"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileMenuOpen && (
        <div
          id="public-mobile-nav"
          className="pointer-events-auto mx-auto mt-2 max-w-6xl rounded-card border border-border/80 bg-surface/95 px-4 py-4 shadow-lg backdrop-blur-md md:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-control px-3 py-2 text-sm font-medium text-text-primary hover:bg-background hover:text-primary"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="mt-3 border-t border-border pt-3">
            {dashboardPath ? (
              <Link
                to={dashboardPath}
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center justify-center rounded-control bg-gradient-to-r from-primary to-blue-700 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-primary/25"
              >
                Open Dashboard
              </Link>
            ) : (
              <Button
                variant="primary"
                onClick={handlePrimaryClick}
                className="w-full bg-gradient-to-r from-primary to-blue-700 shadow-sm shadow-primary/25"
              >
                Sign In
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

export default PublicNavbar
