import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import { tokenStorage } from '@infrastructure/storage/in-memory-token.storage'

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean; _skipRefresh?: boolean }

interface RefreshOptions {
  // Returns the new access token (string) on success, or null on failure. The refresh token rides
  // in an httpOnly cookie, so nothing is passed in. The implementation owns its own single-flight,
  // so a burst of 401s collapses into one refresh round-trip.
  refresh: () => Promise<string | null>
  onAuthFail: () => void
  isAuthEndpoint: (url: string) => boolean
}

export const installRefreshOn401 = (client: AxiosInstance, opts: RefreshOptions) => {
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

      // No prior session → don't attempt a cookie refresh that would just 401 anyway.
      if (!tokenStorage.hasPersistedSession()) {
        opts.onAuthFail()
        return Promise.reject(error)
      }

      config._retry = true

      const newToken = await opts.refresh()
      if (!newToken) {
        opts.onAuthFail()
        return Promise.reject(error)
      }

      // Replay with the fresh token. The request interceptor re-attaches it too, but set it
      // explicitly so the retried config is correct regardless of interceptor ordering.
      if (config.headers) config.headers.set('Authorization', `Bearer ${newToken}`)
      return client.request(config)
    },
  )
}
