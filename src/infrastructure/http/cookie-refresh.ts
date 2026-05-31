import axios from 'axios'
import { API_BASE } from './api-base'
import { getCsrfToken, setCsrfToken, XSRF_HEADER } from './xsrf'
import { unwrap } from './unwrap-result'
import { toAuthSession } from '@infrastructure/mappers/auth.mapper'
import { tokenStorage } from '@infrastructure/storage/in-memory-token.storage'
import { useSessionStore } from '@stores/session.store'
import type { AuthSessionDto, CsrfTokenDto } from '@infrastructure/dtos/auth.dto'

// Cookie-authenticated refresh shared by the 401 interceptor and the proactive timer.
//
// 1. Seeds a fresh antiforgery request token into memory (GET /auth/csrf) — the readable cookie
//    isn't visible to JS on a cross-origin SPA, so the body is the reliable channel.
// 2. Refreshes (POST /auth/refresh) using the cookie + the X-XSRF-TOKEN header.
//
// Deliberately uses a bare axios call (not the shared `http` instance) so it never re-enters the
// request/response interceptors — in particular it sends NO Authorization header, so a proactive
// refresh while the current access token is still valid doesn't trip the backend's
// "current access token is valid → 400" guard.
//
// Single-flight: concurrent callers (a burst of 401s, or a 401 racing the proactive timer) share
// one round-trip and the same rotated refresh token, instead of stampeding the endpoint.
let inFlight: Promise<string | null> | null = null

const run = async (): Promise<string | null> => {
  try {
    const csrfRes = await axios.get<CsrfTokenDto>(`${API_BASE}/auth/csrf`, {
      withCredentials: true,
    })
    const csrf = unwrap<CsrfTokenDto>(csrfRes)
    if (csrf.ok && csrf.value?.csrfToken) setCsrfToken(csrf.value.csrfToken)

    const res = await axios.post<AuthSessionDto>(`${API_BASE}/auth/refresh`, null, {
      withCredentials: true,
      headers: { [XSRF_HEADER]: getCsrfToken() ?? '' },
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
}

export const cookieRefresh = (): Promise<string | null> => {
  inFlight ??= run().finally(() => {
    inFlight = null
  })
  return inFlight
}
