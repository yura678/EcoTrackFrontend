import type { Id } from '@domain/shared'
import type { AuthRepository } from '../ports/AuthRepository'

export const switchEnterpriseCommand =
  (repo: AuthRepository) =>
  (enterpriseId: Id<'Enterprise'>) =>
    repo.switchEnterprise(enterpriseId)
