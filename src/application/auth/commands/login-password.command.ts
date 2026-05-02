import type { AuthRepository, PasswordLoginInput } from '../ports/AuthRepository'

export const loginPasswordCommand =
  (repo: AuthRepository) =>
  (input: PasswordLoginInput) =>
    repo.loginPassword(input)
