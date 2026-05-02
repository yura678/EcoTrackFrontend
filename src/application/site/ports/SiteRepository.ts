import type { Id, Result } from '@domain/shared'
import type { Site } from '@domain/enterprise'

export interface SiteInput {
  readonly enterpriseId: Id<'Enterprise'>
  readonly name: string
  readonly address: string
  readonly lat?: number
  readonly lng?: number
  readonly elevation?: number
  readonly sanitaryZoneRadiusMeters?: number
}

export interface SiteRepository {
  listForEnterprise(
    enterpriseId: Id<'Enterprise'>,
    options?: { readonly includeDeleted?: boolean },
  ): Promise<Result<readonly Site[]>>
  getById(id: Id<'Site'>, options?: { readonly includeDeleted?: boolean }): Promise<Result<Site>>
  create(input: SiteInput): Promise<Result<Site>>
  update(id: Id<'Site'>, input: SiteInput): Promise<Result<Site>>
  delete(id: Id<'Site'>): Promise<Result<Site>>
  restore(id: Id<'Site'>): Promise<Result<Site>>
}
