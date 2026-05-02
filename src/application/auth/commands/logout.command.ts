import type { AuthRepository } from '../ports/AuthRepository'

export const logoutCommand = (repo: AuthRepository) => () => repo.logout()
