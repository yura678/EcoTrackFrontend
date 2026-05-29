import { Navigate } from 'react-router-dom'
import { useIsSuperAdmin } from '@stores/session.store'

// SuperAdmin lands on Enterprises (their main job); tenant-scoped users land on Dashboard.
// Wired into the index route so a bare `/` doesn't bounce a SuperAdmin through a Dashboard
// that immediately forbids them.
export const RootRedirect = () => {
  const isSuperAdmin = useIsSuperAdmin()
  return <Navigate to={isSuperAdmin ? '/admin/enterprises' : '/dashboard'} replace />
}
