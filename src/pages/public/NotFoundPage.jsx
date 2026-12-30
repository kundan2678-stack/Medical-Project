import { Link } from 'react-router-dom'
import { AlertCircle, ArrowLeft, LogIn } from 'lucide-react'

/**
 * Fallback 404 route for unrecognized URLs.
 */
function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-text-primary">
      <div className="w-full max-w-md rounded-section border border-border bg-surface p-8 text-center shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-error/10 text-error">
          <AlertCircle className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
          404 · Page Not Found
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-navy">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-sm text-text-muted">
          The route you requested does not exist in MediQueue Phase 1.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-control border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-background"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Landing Page</span>
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 rounded-control bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Demo Login</span>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default NotFoundPage
