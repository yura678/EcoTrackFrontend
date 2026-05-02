import type { AuthRepository, VerifyCodeInput } from '../ports/AuthRepository'

export const verifyLoginCodeCommand =
  (repo: AuthRepository) =>
  (input: VerifyCodeInput) =>
    repo.verifyLoginCode(input)
