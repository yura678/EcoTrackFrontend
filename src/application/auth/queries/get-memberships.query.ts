import type { AuthRepository } from '../ports/AuthRepository'

export const getMembershipsQuery = (repo: AuthRepository) => () => repo.getMemberships()
