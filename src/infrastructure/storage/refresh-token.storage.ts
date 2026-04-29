const KEY = 'ecotrack.refresh'

export const refreshTokenStorage = {
  get(): string | null {
    try {
      return localStorage.getItem(KEY)
    } catch {
      return null
    }
  },
  set(token: string | null) {
    try {
      if (token === null) localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, token)
    } catch {
      /* ignored */
    }
  },
  clear() {
    this.set(null)
  },
}
