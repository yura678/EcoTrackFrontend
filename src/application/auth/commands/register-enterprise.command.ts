import type { AuthRepository, RegisterEnterpriseInput } from '../ports/AuthRepository'

export const registerEnterpriseCommand =
  (repo: AuthRepository) =>
  (input: RegisterEnterpriseInput) =>
    repo.registerEnterprise(input)
