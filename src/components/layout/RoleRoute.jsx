import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useApp } from '../../context/useApp'
import Button from '../common/Button'

/**
 * Client-side demonstration route guard.
 * Waits for initial `/api/bootstrap` hydration, surfaces retry UI if unreachable,
 * redirects unselected visitors to `/login`, and routes mismatched roles home.
 */
function RoleRoute({ allowedRoles = [], children }) {
  const { isLoading, currentUser, storageError, retryBootstrap } = useApp()
  const location = useLocation()

  if (isLoading) {
    return (
      <div
        role="status"
        className="flex min-h-screen items-center justify-center bg-background text-text-muted"
      >
        <div className="flex items-center gap-2.5 rounded-card border border-border bg-surface px-5 py-3 text-sm font-medium shadow-card">
          <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
          <span>Connecting to MediQueue clinic data...</span>
        </div>
      </div>
    )
  }

  if (!currentUser && storageError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-text-primary">
        <div
          role="alert"
          className="w-full max-w-md space-y-4 rounded-section border border-border bg-surface p-7 text-center shadow-card"
        >
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-error/10 text-error">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl font-bold text-navy">
            Backend Server Unreachable
          </h1>
          <p className="text-sm text-text-muted">{storageError}</p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Button variant="primary" size="sm" onClick={retryBootstrap}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Retry Connection</span>
            </Button>
            <Link
              to="/login"
              className="rounded-control border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-text-primary hover:bg-background"
            >
              Go to Demo Login
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!currentUser) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to={`/${currentUser.role}`} replace />
  }

  return children
}

export default RoleRoute
