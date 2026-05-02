import type { Id, PageRequest, PageResult, Result } from '@domain/shared'
import type { Enterprise, RiskGroup } from '@domain/enterprise'

export interface CreateEnterpriseInput {
  readonly name: string
  readonly edrpou: string
  readonly address: string
  readonly riskGroup: RiskGroup
  readonly sectorId: Id<'Sector'>
}

export interface UpdateEnterpriseInput {
  readonly name: string
  readonly address: string
  readonly riskGroup: RiskGroup
  readonly sectorId: Id<'Sector'>
}

export interface EnterpriseRepository {
  getPage(page: PageRequest): Promise<Result<PageResult<Enterprise>>>
  getById(id: Id<'Enterprise'>, includeSites?: boolean): Promise<Result<Enterprise>>
  getByEdrpou(edrpou: string): Promise<Result<Enterprise>>
  getCurrent(): Promise<Result<Enterprise>>
  create(input: CreateEnterpriseInput): Promise<Result<Enterprise>>
  update(id: Id<'Enterprise'>, input: UpdateEnterpriseInput): Promise<Result<Enterprise>>
  delete(id: Id<'Enterprise'>): Promise<Result<Enterprise>>
  restore(id: Id<'Enterprise'>): Promise<Result<Enterprise>>
  getPending(page: PageRequest): Promise<Result<PageResult<Enterprise>>>
  approve(id: Id<'Enterprise'>): Promise<Result<Enterprise>>
  reject(id: Id<'Enterprise'>, reason: string): Promise<Result<Enterprise>>
}
