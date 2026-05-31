import axios from 'axios'
import { authAttachInterceptor } from './interceptors/auth-attach.interceptor'
import { normalizeAxiosError } from './interceptors/error-normalize.interceptor'
import { installRefreshOn401 } from './interceptors/refresh-on-401.interceptor'
import { readXsrfToken, XSRF_HEADER } from './xsrf'
import { unwrap } from './unwrap-result'
import { tokenStorage } from '@infrastructure/storage/in-memory-token.storage'
import { useSessionStore } from '@stores/session.store'
import { toAuthSession } from '@infrastructure/mappers/auth.mapper'
import type { AuthSessionDto } from '@infrastructure/dtos/auth.dto'

const BASE = `${import.meta.env.VITE_API_BASE_URL ?? ''}/api/v1`

export const http = axios.create({
  baseURL: BASE,
  // Send the httpOnly refresh cookie + antiforgery cookie on cross-origin API calls.
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

http.interceptors.request.use(authAttachInterceptor)

// Echo the antiforgery request token back in the X-XSRF-TOKEN header. Only /auth/refresh
// validates it server-side, but attaching it everywhere is harmless and future-proof.
http.interceptors.request.use((config) => {
  const token = readXsrfToken()
  if (token) config.headers.set(XSRF_HEADER, token)
  return config
})

installRefreshOn401(http, {
  isAuthEndpoint: (url) => url.startsWith('/auth') || url.includes('/auth/'),
  onAuthFail: () => {
    tokenStorage.clear()
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      window.location.assign('/login')
    }
  },
  // The refresh token is an httpOnly cookie, so we send no body — just the cookie (via
  // withCredentials) and the antiforgery header. Uses a bare axios call to dodge this very
  // interceptor; hydrates the whole session and returns the access-token string to replay with.
  refresh: async () => {
    try {
      const res = await axios.post<AuthSessionDto>(`${BASE}/auth/refresh`, null, {
        withCredentials: true,
        headers: { [XSRF_HEADER]: readXsrfToken() ?? '' },
      })
      const r = unwrap<AuthSessionDto>(res)
      if (!r.ok) return null
      const session = toAuthSession(r.value)
      tokenStorage.setAccessToken(session.token.token, session.token.expiresAt)
      tokenStorage.markPersistedSession()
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
