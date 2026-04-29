import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import { tokenStorage } from '@infrastructure/storage/in-memory-token.storage'

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean; _skipRefresh?: boolean }

interface RefreshOptions {
  // Receives the current refresh token; returns the new access token (string) on success.
  // The implementation is responsible for updating the session store + token storage with
  // whatever shape the backend returned (e.g. AuthSession with bundled profile).
  refresh: (refreshToken: string) => Promise<string | null>
  onAuthFail: () => void
  isAuthEndpoint: (url: string) => boolean
}

export const installRefreshOn401 = (client: AxiosInstance, opts: RefreshOptions) => {
  let inFlight: Promise<string | null> | null = null

  client.interceptors.response.use(
    (r) => r,
    async (error: AxiosError) => {
      const config = error.config as RetryConfig | undefined
      const status = error.response?.status

      if (!config || status !== 401 || config._retry || config._skipRefresh) {
        return Promise.reject(error)
      }
      if (config.url && opts.isAuthEndpoint(config.url)) {
        return Promise.reject(error)
      }

      const refreshToken = tokenStorage.getRefreshToken()
      if (!refreshToken) {
        opts.onAuthFail()
        return Promise.reject(error)
      }

      config._retry = true

      inFlight ??= (async () => {
        try {
          const newToken = await opts.refresh(refreshToken)
          if (!newToken) {
            opts.onAuthFail()
            return null
          }
          return newToken
        } catch {
          opts.onAuthFail()
          return null
        } finally {
          inFlight = null
        }
      })()

      const newToken = await inFlight
      if (!newToken) return Promise.reject(error)

      if (config.headers) config.headers.set('Authorization', `Bearer ${newToken}`)
      return client.request(config)
    },
  )
}
