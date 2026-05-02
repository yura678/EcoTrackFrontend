import type { AuthRepository, RefreshInput } from '../ports/AuthRepository'

export const refreshTokenCommand =
  (repo: AuthRepository) =>
  (input: RefreshInput) =>
    repo.refresh(input)
