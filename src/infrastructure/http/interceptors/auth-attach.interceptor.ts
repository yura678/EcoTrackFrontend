import type { InternalAxiosRequestConfig } from 'axios'
import { tokenStorage } from '@infrastructure/storage/in-memory-token.storage'

export const authAttachInterceptor = (config: InternalAxiosRequestConfig) => {
  const token = tokenStorage.getAccessToken()
  if (token && config.headers) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
}
