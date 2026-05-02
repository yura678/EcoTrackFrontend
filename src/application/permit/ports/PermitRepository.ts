import type { Id, PageResult, Result } from '@domain/shared'
import type { LimitPeriod, LimitType, Permit, PermitType } from '@domain/permit'

export interface EmissionLimitInput {
  readonly id?: Id<'Limit'>
  readonly value: number
  readonly limitType: LimitType
  readonly period: LimitPeriod
  readonly pollutantId: Id<'Pollutant'>
  readonly unitId: Id<'MeasureUnit'>
  readonly emissionSourceId?: Id<'EmissionSource'>
  readonly installationId?: Id<'Installation'>
  readonly validFrom: Date
  readonly validTo?: Date
}

export interface PermitInput {
  readonly number: string
  readonly permitType: PermitType
  readonly authority: string
  readonly notes?: string
  readonly issuedAt: Date
  readonly validUntil: Date
  readonly limits: readonly EmissionLimitInput[]
}

export interface PermitPageFilters {
  readonly installationId: Id<'Installation'>
  readonly page: number
  readonly pageSize: number
  readonly from?: Date
  readonly to?: Date
}

export interface PermitRepository {
  getPage(filters: PermitPageFilters): Promise<Result<PageResult<Permit>>>
  getById(id: Id<'Permit'>): Promise<Result<Permit>>
  create(installationId: Id<'Installation'>, input: PermitInput): Promise<Result<Permit>>
  update(id: Id<'Permit'>, input: PermitInput): Promise<Result<Permit>>
  archive(id: Id<'Permit'>): Promise<Result<Permit>>
  activate(id: Id<'Permit'>): Promise<Result<Permit>>
  revoke(id: Id<'Permit'>): Promise<Result<Permit>>
  delete(id: Id<'Permit'>): Promise<Result<Permit>>
}
