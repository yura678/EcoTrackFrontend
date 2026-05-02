import type { Id, Result } from '@domain/shared'
import type { Installation, InstallationStatus } from '@domain/enterprise'

export interface InstallationCreateInput {
  readonly siteId: Id<'Site'>
  readonly name: string
  readonly iedCategoryId: Id<'IedCategory'>
  readonly status: InstallationStatus
}

export interface InstallationUpdateInput {
  readonly name: string
  readonly iedCategoryId: Id<'IedCategory'>
}

export interface InstallationRepository {
  listForSite(siteId: Id<'Site'>): Promise<Result<readonly Installation[]>>
  getById(id: Id<'Installation'>, includeEmissionSources?: boolean): Promise<Result<Installation>>
  create(input: InstallationCreateInput): Promise<Result<Installation>>
  update(id: Id<'Installation'>, input: InstallationUpdateInput): Promise<Result<Installation>>
  setStatus(id: Id<'Installation'>, status: InstallationStatus): Promise<Result<Installation>>
}
