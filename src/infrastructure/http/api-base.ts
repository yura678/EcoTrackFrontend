// Shared API base URL. Lives in its own module so both the axios instance (axios-client) and the
// bare-axios refresh helper (cookie-refresh) can import it without a circular dependency.
export const API_BASE = `${import.meta.env.VITE_API_BASE_URL ?? ''}/api/v1`
