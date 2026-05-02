import type { Id, PageResult, Result } from '@domain/shared'
import type { AirEmissionSource, EmissionMedium, EmissionSource, WaterEmissionSource } from '@domain/emission-source'

export interface EmissionSourcePageFilters {
  readonly installationId: Id<'Installation'>
  readonly medium?: EmissionMedium
  readonly page: number
  readonly pageSize: number
  readonly includeDeleted?: boolean
}

export interface AirEmissionSourceInput {
  readonly code: string
  readonly lat: number
  readonly lng: number
  readonly stackHeightMeters: number
  readonly stackDiameterMeters: number
  readonly designFlowRate: number
}

export interface WaterEmissionSourceInput {
  readonly code: string
  readonly lat: number
  readonly lng: number
  readonly receiver: string
  readonly designFlowRate: number
}

export interface GetEmissionSourceOptions {
  readonly includeDeleted?: boolean
}

export interface EmissionSourceRepository {
  getPage(filters: EmissionSourcePageFilters): Promise<Result<PageResult<EmissionSource>>>
  getById(id: Id<'EmissionSource'>, options?: GetEmissionSourceOptions): Promise<Result<EmissionSource>>
  createAir(installationId: Id<'Installation'>, input: AirEmissionSourceInput): Promise<Result<AirEmissionSource>>
  createWater(installationId: Id<'Installation'>, input: WaterEmissionSourceInput): Promise<Result<WaterEmissionSource>>
  updateAir(id: Id<'EmissionSource'>, input: AirEmissionSourceInput): Promise<Result<AirEmissionSource>>
  updateWater(id: Id<'EmissionSource'>, input: WaterEmissionSourceInput): Promise<Result<WaterEmissionSource>>
  delete(id: Id<'EmissionSource'>): Promise<Result<EmissionSource>>
  restore(id: Id<'EmissionSource'>): Promise<Result<EmissionSource>>
}
