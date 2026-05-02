import type { Id, Result } from '@domain/shared'
import type { DevicePollutantCapability } from '@domain/monitoring'

export interface CreateDevicePollutantCapabilityInput {
  readonly pollutantId: Id<'Pollutant'>
  readonly rangeMin: number
  readonly rangeMax: number
  readonly rangeUnitId: Id<'MeasureUnit'>
  readonly accuracyClass?: string
  readonly expectedIntervalMinutes: number
}

export interface UpdateDevicePollutantCapabilityInput {
  readonly rangeMin: number
  readonly rangeMax: number
  readonly rangeUnitId: Id<'MeasureUnit'>
  readonly accuracyClass?: string
  readonly expectedIntervalMinutes: number
}

export interface DevicePollutantCapabilityRepository {
  listForDevice(
    deviceId: Id<'MonitoringDevice'>,
  ): Promise<Result<readonly DevicePollutantCapability[]>>
  getById(
    id: Id<'DevicePollutantCapability'>,
  ): Promise<Result<DevicePollutantCapability>>
  create(
    deviceId: Id<'MonitoringDevice'>,
    input: CreateDevicePollutantCapabilityInput,
  ): Promise<Result<DevicePollutantCapability>>
  update(
    id: Id<'DevicePollutantCapability'>,
    input: UpdateDevicePollutantCapabilityInput,
  ): Promise<Result<DevicePollutantCapability>>
  delete(
    id: Id<'DevicePollutantCapability'>,
  ): Promise<Result<DevicePollutantCapability>>
}
