// Reads the JS-readable XSRF-TOKEN cookie the backend sets (via GET /auth/csrf and every
// token-issuing response) and echoes it back in the X-XSRF-TOKEN header so the cookie-
// authenticated /auth/refresh endpoint passes antiforgery validation.
export const XSRF_COOKIE = 'XSRF-TOKEN'
export const XSRF_HEADER = 'X-XSRF-TOKEN'

export const readXsrfToken = (): string | null => {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${XSRF_COOKIE}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}
