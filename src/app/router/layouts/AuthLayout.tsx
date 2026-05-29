import { Suspense } from 'react'
import { Outlet, Navigate, useLocation } from 'react-router-dom'
import { Leaf } from 'lucide-react'
import { useAuthStatus, useIsSuperAdmin } from '@stores/session.store'
import { AuthCardSkeleton } from '@/shared/feedback/AuthCardSkeleton'

// /join hosts the invitation-accept flow for already-signed-in users, so the usual
// "kick authenticated users to /dashboard" rule must not apply here.
const ALLOW_AUTHENTICATED_PATHS = new Set(['/join'])

export const AuthLayout = () => {
  const status = useAuthStatus()
  const isSuperAdmin = useIsSuperAdmin()
  const location = useLocation()

  // Don't redirect away from /login until we've actually resolved the session — otherwise
  // a hard refresh on /login flashes a Navigate then bounces back when bootstrap finishes.
  // SuperAdmin has no enterprise context, so /dashboard would hit ForbiddenState — route
  // them to their actual home page.
  if (status === 'authenticated' && !ALLOW_AUTHENTICATED_PATHS.has(location.pathname))
    return <Navigate to={isSuperAdmin ? '/admin/enterprises' : '/dashboard'} replace />

  // The chrome (logo header + centered card slot) renders immediately. The card-shaped skeleton
  // fills the slot both while the session is resolving and while the page's lazy chunk loads, so
  // there's no flash of an empty/uncentred screen and no layout shift when the form mounts.
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="p-6 flex items-center gap-2 font-semibold">
        <Leaf className="size-5 text-primary" /> EcoTrack
      </header>
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          {status === 'loading' ? (
            <AuthCardSkeleton />
          ) : (
            <Suspense fallback={<AuthCardSkeleton />}>
              <Outlet />
            </Suspense>
          )}
        </div>
      </main>
    </div>
  )
}
