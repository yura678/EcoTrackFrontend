import axios from 'axios'
import { authAttachInterceptor } from './interceptors/auth-attach.interceptor'
import { normalizeAxiosError } from './interceptors/error-normalize.interceptor'
import { installRefreshOn401 } from './interceptors/refresh-on-401.interceptor'
import { tokenStorage } from '@infrastructure/storage/in-memory-token.storage'
import { useSessionStore } from '@stores/session.store'
import { toAuthSession } from '@infrastructure/mappers/auth.mapper'
import type { AuthSessionDto } from '@infrastructure/dtos/auth.dto'

const BASE = `${import.meta.env.VITE_API_BASE_URL ?? ''}/api/v1`

export const http = axios.create({
  baseURL: BASE,
  withCredentials: false,
  headers: { 'Content-Type': 'application/json' },
})

http.interceptors.request.use(authAttachInterceptor)

installRefreshOn401(http, {
  isAuthEndpoint: (url) => url.startsWith('/auth') || url.includes('/auth/'),
  onAuthFail: () => {
    tokenStorage.clear()
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      window.location.assign('/login')
    }
  },
  // Refresh path: the backend now returns AuthSession (token + profile) so we hydrate the
  // whole session in one shot. The interceptor only needs the access-token string back to
  // replay the original request.
  refresh: async (refreshToken) => {
    try {
      const res = await axios.post<AuthSessionDto>(`${BASE}/auth/refresh`, { refreshToken })
      const session = toAuthSession(res.data)
      tokenStorage.setAccessToken(session.token.token, session.token.expiresAt)
      tokenStorage.setRefreshToken(session.token.refreshToken)
      useSessionStore.getState().setSession(session.token, session.profile)
      return session.token.token
    } catch {
      return null
    }
  },
})

http.interceptors.response.use(
  (r) => r,
  (err) => Promise.reject(normalizeAxiosError(err)),
)
