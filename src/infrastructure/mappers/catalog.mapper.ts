import { Id } from '@domain/shared/id'
import type { MeasureUnit, Pollutant } from '@domain/emission-source'
import type { MeasureUnitDto, PollutantDto } from '@infrastructure/dtos/catalog.dto'

export const toMeasureUnit = (dto: MeasureUnitDto): MeasureUnit => ({
  id: Id<'MeasureUnit'>(dto.id),
  symbol: dto.symbol,
  dimension: dto.dimension,
  toBaseFactor: dto.toBaseFactor,
  createdAt: new Date(dto.createdAt),
})

export const toPollutant = (dto: PollutantDto): Pollutant => ({
  id: Id<'Pollutant'>(dto.id),
  code: dto.code,
  name: dto.name,
  casNumber: dto.casNumber,
  category: dto.category,
  media: dto.media,
  defaultDimension: dto.defaultDimension,
  canonicalUnitId: Id<'MeasureUnit'>(dto.canonicalUnitId),
  molarMass: dto.molarMass,
  defaultO2Reference: dto.defaultO2Reference,
  eprtrThresholdKgYear: dto.eprtrThresholdKgYear,
  createdAt: new Date(dto.createdAt),
  updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : null,
})
