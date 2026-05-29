import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { useActiveEnterpriseId } from '@stores/session.store'
import { Sidebar } from '@/shared/layout/Sidebar'
import { Topbar } from '@/shared/layout/Topbar'
import { PageSkeleton } from '@/shared/feedback/PageSkeleton'
import { ComplianceLiveBridge } from './ComplianceLiveBridge'

export const AppLayout = () => {
  // Re-mount the routed page whenever the active enterprise changes. Permission gates and
  // pages cache their evaluation across renders; without a hard remount, switching to an
  // enterprise where the current path has different permissions can keep showing the stale
  // ForbiddenState (or stale page data) until a second switch unsticks it.
  const activeEnterpriseId = useActiveEnterpriseId()
  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Invisible SignalR bridge — wires the compliance hub once the user is authenticated
          so toasts and React Query invalidations fire on any page, not only notifications. */}
      <ComplianceLiveBridge />
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar />
        <main className="flex-1 overflow-auto p-6">
          {/* Suspense lives here, inside the chrome, so a page's lazy chunk loading shows a
              page-shaped skeleton in the content area while the sidebar/top bar stay put —
              instead of the whole shell being replaced by a bare app-level fallback. */}
          <Suspense fallback={<PageSkeleton />}>
            <Outlet key={activeEnterpriseId ?? 'no-enterprise'} />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
