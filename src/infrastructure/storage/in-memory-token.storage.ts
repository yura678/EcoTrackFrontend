import type { TokenStorage } from '@application/auth/ports/TokenStorage'
import { useSessionStore } from '@stores/session.store'
import { refreshTokenStorage } from './refresh-token.storage'

// Thin shim — the access token lives inside the session store (single source of truth),
// while the refresh token persists across reloads in localStorage. clear() resets both
// AND flips the session store to 'unauthenticated' so guards/selectors react.
export const tokenStorage: TokenStorage = {
  getAccessToken: () => useSessionStore.getState().accessToken,
  setAccessToken: (token, expiresAt) =>
    useSessionStore.getState().setAccessToken(token, expiresAt),
  getRefreshToken: () => refreshTokenStorage.get(),
  setRefreshToken: (token) => refreshTokenStorage.set(token),
  clear: () => {
    useSessionStore.getState().reset()
    refreshTokenStorage.clear()
  },
}
