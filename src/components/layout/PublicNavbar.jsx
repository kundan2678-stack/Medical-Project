import { useState } from 'react'
import { Activity, Menu, X } from 'lucide-react'
import { Button } from '../common'

const NAV_LINKS = [
  { label: 'Doctors', href: '#doctors-preview' },
  { label: 'Services', href: '#services' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Why MediQueue', href: '#why-mediqueue' },
]

/**
 * Sticky public top navigation bar with responsive mobile menu.
 */
function PublicNavbar({ onDemoLoginClick }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleDemoClick = () => {
    setMobileMenuOpen(false)
    onDemoLoginClick?.()
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <a
          href="#top"
          className="flex items-center gap-2.5 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-control bg-primary text-white">
            <Activity className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-navy">
            MediQueue
          </span>
        </a>

        <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-text-muted transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-sm-token px-1 py-0.5"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Button variant="outline" size="sm" onClick={handleDemoClick}>
            Find Doctors
          </Button>
          <Button variant="primary" size="sm" onClick={handleDemoClick}>
            Demo Login
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="public-mobile-nav"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex items-center justify-center rounded-control border border-border p-2 text-navy hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 md:hidden cursor-pointer"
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
          className="border-t border-border bg-surface px-4 py-4 md:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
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
          <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={handleDemoClick} className="w-full">
              Find Doctors
            </Button>
            <Button variant="primary" onClick={handleDemoClick} className="w-full">
              Demo Login
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}

export default PublicNavbar
