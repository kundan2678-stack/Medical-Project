import { Navigate, useLocation } from 'react-router-dom'
import { useApp } from '../../context/useApp'

/**
 * Client-side demonstration route guard.
 * Redirects unauthenticated visitors to `/login` and mismatched roles to their own dashboard.
 */
function RoleRoute({ allowedRoles = [], children }) {
  const { currentUser } = useApp()
  const location = useLocation()

  if (!currentUser) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to={`/${currentUser.role}`} replace />
  }

  return children
}

export default RoleRoute
