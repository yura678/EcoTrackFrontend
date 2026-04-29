import { useEffect, useRef, type ReactNode } from 'react'
import { container } from '@app/di/container'
import { useSessionStore } from '@stores/session.store'
import { Skeleton } from '@/shared/ui/skeleton'

// Cold-start hydration. The backend now bundles the profile into /auth/refresh, so a single
// roundtrip recovers the full session. If there's no refresh token in storage we land in
// 'unauthenticated' immediately and the router shows the public routes.
//
// Every failure mode MUST land us in 'unauthenticated' — leaving the store in 'loading'
// would freeze the whole UI on the bootstrap skeleton forever. The repo signature returns
// Result<...> but the axios error-normalize interceptor rejects with AppErrorException, so
// the await below can throw too — hence the outer try/catch.
const bootstrap = async () => {
  try {
    const refreshToken = container.tokenStorage.getRefreshToken()
    if (!refreshToken) {
      useSessionStore.getState().setStatus('unauthenticated')
      return
    }

    const result = await container.authRepository.refresh({ refreshToken })
    if (!result.ok) {
      container.tokenStorage.clear()
      useSessionStore.getState().setStatus('unauthenticated')
      return
    }

    const { token, profile } = result.value
    container.tokenStorage.setAccessToken(token.token, token.expiresAt)
    container.tokenStorage.setRefreshToken(token.refreshToken)
    useSessionStore.getState().setSession(token, profile)
  } catch {
    // Network down, refresh token rejected, backend 5xx — any failure means we couldn't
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
