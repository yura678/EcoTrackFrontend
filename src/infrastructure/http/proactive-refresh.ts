import { useSessionStore } from '@stores/session.store'
import { cookieRefresh } from './cookie-refresh'

// Refresh this many ms before the access token actually expires, so requests never race a
// just-expired token — and the happy path avoids the reactive 401→refresh→retry round-trip.
const REFRESH_SKEW_MS = 60_000

let timer: ReturnType<typeof setTimeout> | null = null
let started = false

const clearTimer = () => {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
}

const schedule = (expiresAt: Date | null) => {
  clearTimer()
  if (!expiresAt) return
  // If we're already inside the skew window, refresh on the next tick (delay clamped to 0).
  const delay = Math.max(0, expiresAt.getTime() - Date.now() - REFRESH_SKEW_MS)
  timer = setTimeout(() => {
    void cookieRefresh()
  }, delay)
}

// Watch the session for token expiry and refresh proactively. A successful refresh writes a fresh
// expiry into the store, which re-fires this subscription and reschedules the next refresh;
// logout/reset sets expiry to null and cancels the timer. Idempotent — call once at app bootstrap.
export const startProactiveRefresh = (): void => {
  if (started) return
  started = true

  schedule(useSessionStore.getState().accessTokenExpiresAt)

  useSessionStore.subscribe((state, prev) => {
    if (state.accessTokenExpiresAt !== prev.accessTokenExpiresAt) {
      schedule(state.accessTokenExpiresAt)
    }
  })
}
