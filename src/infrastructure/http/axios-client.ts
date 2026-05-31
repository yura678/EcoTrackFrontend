import axios from 'axios'
import { authAttachInterceptor } from './interceptors/auth-attach.interceptor'
import { normalizeAxiosError } from './interceptors/error-normalize.interceptor'
import { installRefreshOn401 } from './interceptors/refresh-on-401.interceptor'
import { getCsrfToken, XSRF_HEADER } from './xsrf'
import { cookieRefresh } from './cookie-refresh'
import { tokenStorage } from '@infrastructure/storage/in-memory-token.storage'
import { API_BASE } from './api-base'

export const http = axios.create({
  baseURL: API_BASE,
  // Send the httpOnly refresh cookie + antiforgery cookie on cross-origin API calls.
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

http.interceptors.request.use(authAttachInterceptor)

// Echo the antiforgery request token back in the X-XSRF-TOKEN header. Prefer the in-memory token
// (cross-origin safe); fall back to the readable cookie for same-origin. Only /auth/refresh
// validates it server-side, but attaching it everywhere is harmless and future-proof.
http.interceptors.request.use((config) => {
  const token = getCsrfToken()
  if (token) config.headers.set(XSRF_HEADER, token)
  return config
})

// Endpoints that must NOT trigger a refresh-and-retry on 401: the refresh flow itself (loop
// prevention) and the anonymous endpoints where a 401 means "bad credentials", not "expired
// token". Everything else under /auth (memberships, switch-enterprise, logout) stays refreshable.
const NON_REFRESHABLE = [
  '/auth/refresh',
  '/auth/csrf',
  '/auth/login',
  '/auth/register',
  '/auth/confirm-email',
  '/auth/resend-confirmation',
  '/auth/forgot-password',
  '/auth/reset-password',
]

installRefreshOn401(http, {
  isAuthEndpoint: (url) => NON_REFRESHABLE.some((p) => url.startsWith(p) || url.includes(p)),
  onAuthFail: () => {
    tokenStorage.clear()
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      window.location.assign('/login')
    }
  },
  // Cookie-based refresh (no body, no Authorization). Single-flight lives inside cookieRefresh,
  // so a burst of 401s shares one round-trip; on success it returns the access token to replay with.
  refresh: cookieRefresh,
})

http.interceptors.response.use(
  (r) => r,
  (err) => Promise.reject(normalizeAxiosError(err)),
)
