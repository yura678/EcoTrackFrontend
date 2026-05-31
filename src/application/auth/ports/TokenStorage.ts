export interface TokenStorage {
  getAccessToken(): string | null
  setAccessToken(token: string | null, expiresAt: Date | null): void
  // Non-sensitive hint (NOT a token): records that a session existed so cold-start bootstrap
  // knows whether to attempt a cookie-based refresh. The refresh token itself is an httpOnly cookie.
  hasPersistedSession(): boolean
  markPersistedSession(): void
  clear(): void
}
