import { useEffect, useRef, type ReactNode } from 'react'
import { container } from '@app/di/container'
import { useSessionStore } from '@stores/session.store'
import { startProactiveRefresh } from '@infrastructure/http/proactive-refresh'
import { Skeleton } from '@/shared/ui/skeleton'

// Cold-start hydration. The refresh token is an httpOnly cookie now, so we can't read it from
// JS — instead we keep a non-sensitive hint that a session existed. With the hint present we
// seed the antiforgery token (GET /auth/csrf) then refresh using the cookie; the backend bundles
// the profile into /auth/refresh so a single roundtrip recovers the full session. No hint → we
// land in 'unauthenticated' immediately and make no requests.
//
// Every failure mode MUST land us in 'unauthenticated' — leaving the store in 'loading'
// would freeze the whole UI on the bootstrap skeleton forever. The repo signature returns
// Result<...> but the axios error-normalize interceptor rejects with AppErrorException, so
// the await below can throw too — hence the outer try/catch.
const bootstrap = async () => {
  try {
    if (!container.tokenStorage.hasPersistedSession()) {
      useSessionStore.getState().setStatus('unauthenticated')
      return
    }

    await container.authRepository.csrf()
    const result = await container.authRepository.refresh()
    if (!result.ok) {
      container.tokenStorage.clear()
      useSessionStore.getState().setStatus('unauthenticated')
      return
    }

    const { token, profile } = result.value
    container.tokenStorage.setAccessToken(token.token, token.expiresAt)
    container.tokenStorage.markPersistedSession()
    useSessionStore.getState().setSession(token, profile)
  } catch {
    // Network down, refresh cookie rejected/expired, backend 5xx — any failure means we couldn't
    // recover a session, so unauthenticate and let the user log in fresh.
    container.tokenStorage.clear()
    useSessionStore.getState().setStatus('unauthenticated')
  }
}

export const AuthBootstrapProvider = ({ children }: { children: ReactNode }) => {
  const status = useSessionStore((s) => s.status)
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true
    // Start watching for token expiry before bootstrap hydrates the session, so the first
    // refresh it issues schedules the next proactive one.
    startProactiveRefresh()
    void bootstrap()
  }, [])

  if (status === 'loading') {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-8">
        <div className="space-y-4 w-full max-w-md">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </div>
    )
  }
  return <>{children}</>
}
