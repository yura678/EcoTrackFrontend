import type { Id } from '@domain/shared'
import type { MeasureUnit, Pollutant } from '@domain/emission-source'

export interface DevicePollutantCapability {
  readonly id: Id<'DevicePollutantCapability'>
  readonly deviceId: Id<'MonitoringDevice'>
  readonly pollutantId: Id<'Pollutant'>
  readonly pollutant: Pollutant | null
  readonly rangeMin: number
  readonly rangeMax: number
  readonly rangeUnitId: Id<'MeasureUnit'>
  readonly rangeUnit: MeasureUnit | null
  readonly accuracyClass: string | null
  readonly expectedIntervalMinutes: number
}
