import type { AuthRepository } from '../ports/AuthRepository'

// Refresh token rides in an httpOnly cookie now, so the command takes no input.
export const refreshTokenCommand = (repo: AuthRepository) => () => repo.refresh()
