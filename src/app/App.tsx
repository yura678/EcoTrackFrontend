import { Suspense } from 'react'
import { Loader2 } from 'lucide-react'
import { ThemeProvider } from './providers/ThemeProvider'
import { QueryProvider } from './providers/QueryProvider'
import { ToastProvider } from './providers/ToastProvider'
import { AuthBootstrapProvider } from './providers/AuthBootstrapProvider'
import { AppRouter } from './router/router'

// SignalR compliance hub is now wired from ComplianceLiveBridge inside AppLayout — there it
// has Router context so the toast's "View" action can call useNavigate. Mounting the hook
// here (outside the Router) crashed every render with "useNavigate must be used within a
// Router" → blank page.
export const App = () => (
  <ThemeProvider>
    <QueryProvider>
      <AuthBootstrapProvider>
        {/* Safety-net boundary: the layouts now host their own Suspense around the routed
            Outlet, so page chunk-loads show a layout-aware skeleton there. This outer fallback
            only appears before any layout has mounted, so keep it a neutral centred loader. */}
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          }
        >
          <AppRouter />
        </Suspense>
        <ToastProvider />
      </AuthBootstrapProvider>
    </QueryProvider>
  </ThemeProvider>
)
