import type { AuthRepository, RequestCodeInput } from '../ports/AuthRepository'

export const requestLoginCodeCommand =
  (repo: AuthRepository) =>
  (input: RequestCodeInput) =>
    repo.requestLoginCode(input)
