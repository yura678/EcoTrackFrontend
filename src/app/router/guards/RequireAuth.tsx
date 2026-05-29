import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStatus } from '@stores/session.store'
import { LoadingState } from '@/shared/feedback/LoadingState'

export const RequireAuth = () => {
  const status = useAuthStatus()
  const location = useLocation()

  // Don't render <Outlet /> while we're still resolving the session — child loaders
  // would fire without auth headers and trigger spurious 401s.
  if (status === 'loading') return <LoadingState />
  if (status === 'unauthenticated') {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  }
  return <Outlet />
}
