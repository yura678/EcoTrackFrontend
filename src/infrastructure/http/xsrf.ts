// Antiforgery request token plumbing. The backend exposes the token two ways: a JS-readable
// XSRF-TOKEN cookie (works same-origin / shared-host dev) and the body of GET /auth/csrf. On a
// cross-origin SPA the cookie is set host-only to the API domain and is therefore invisible to
// document.cookie on the SPA's domain — so we keep the token from the /auth/csrf body in memory
// and prefer it, falling back to the cookie. Either way it's echoed in the X-XSRF-TOKEN header so
// the cookie-authenticated /auth/refresh endpoint passes antiforgery validation.
export const XSRF_COOKIE = 'XSRF-TOKEN'
export const XSRF_HEADER = 'X-XSRF-TOKEN'

let inMemoryToken: string | null = null

export const setCsrfToken = (token: string | null): void => {
  inMemoryToken = token
}

export const readXsrfToken = (): string | null => {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${XSRF_COOKIE}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}

// In-memory token first (cross-origin safe), cookie second (same-origin fallback).
export const getCsrfToken = (): string | null => inMemoryToken ?? readXsrfToken()
