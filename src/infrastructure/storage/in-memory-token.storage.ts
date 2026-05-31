import type { TokenStorage } from '@application/auth/ports/TokenStorage'
import { useSessionStore } from '@stores/session.store'

// The access token lives in the session store (in-memory single source of truth). The refresh
// token is NOT stored client-side anymore — it rides in an httpOnly cookie set by the backend, so
// JS (and any XSS) can't read it. We keep only a non-sensitive boolean hint in localStorage so
// cold-start bootstrap knows whether to attempt a cookie refresh. clear() resets the session and
// drops the hint.
const SESSION_HINT_KEY = 'ecotrack.session'

export const tokenStorage: TokenStorage = {
  getAccessToken: () => useSessionStore.getState().accessToken,
  setAccessToken: (token, expiresAt) =>
    useSessionStore.getState().setAccessToken(token, expiresAt),
  hasPersistedSession: () => {
    try {
      return localStorage.getItem(SESSION_HINT_KEY) === '1'
    } catch {
      return false
    }
  },
  markPersistedSession: () => {
    try {
      localStorage.setItem(SESSION_HINT_KEY, '1')
    } catch {
      /* ignored */
    }
  },
  clear: () => {
    useSessionStore.getState().reset()
    try {
      localStorage.removeItem(SESSION_HINT_KEY)
    } catch {
      /* ignored */
    }
  },
}
