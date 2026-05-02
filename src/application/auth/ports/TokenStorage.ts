export interface TokenStorage {
  getAccessToken(): string | null
  setAccessToken(token: string | null, expiresAt: Date | null): void
  getRefreshToken(): string | null
  setRefreshToken(token: string | null): void
  clear(): void
}
