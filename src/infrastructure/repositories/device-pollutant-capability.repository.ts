import type {
  CreateDevicePollutantCapabilityInput,
  DevicePollutantCapabilityRepository,
  UpdateDevicePollutantCapabilityInput,
} from '@application/device-pollutant-capability/ports/DevicePollutantCapabilityRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { DevicePollutantCapability } from '@domain/monitoring'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'
import type { MeasureUnitDto, PollutantDto } from '@infrastructure/dtos/catalog.dto'
import { toMeasureUnit, toPollutant } from '@infrastructure/mappers/catalog.mapper'

interface CapabilityDto {
  readonly id: string
  readonly deviceId: string
  readonly pollutantId: string
  readonly pollutant: PollutantDto | null
  readonly rangeMin: number
  readonly rangeMax: number
  readonly rangeUnitId: string
  readonly rangeUnit: MeasureUnitDto | null
  readonly accuracyClass: string | null
  readonly expectedIntervalMinutes: number
}

const toCapability = (dto: CapabilityDto): DevicePollutantCapability => ({
  id: Id<'DevicePollutantCapability'>(dto.id),
  deviceId: Id<'MonitoringDevice'>(dto.deviceId),
  pollutantId: Id<'Pollutant'>(dto.pollutantId),
  pollutant: dto.pollutant ? toPollutant(dto.pollutant) : null,
  rangeMin: dto.rangeMin,
  rangeMax: dto.rangeMax,
  rangeUnitId: Id<'MeasureUnit'>(dto.rangeUnitId),
  rangeUnit: dto.rangeUnit ? toMeasureUnit(dto.rangeUnit) : null,
  accuracyClass: dto.accuracyClass,
  expectedIntervalMinutes: dto.expectedIntervalMinutes,
})

const toCreateBody = (input: CreateDevicePollutantCapabilityInput) => ({
  pollutantId: input.pollutantId,
  rangeMin: input.rangeMin,
  rangeMax: input.rangeMax,
  rangeUnitId: input.rangeUnitId,
  accuracyClass: input.accuracyClass ?? null,
  expectedIntervalMinutes: input.expectedIntervalMinutes,
})

const toUpdateBody = (input: UpdateDevicePollutantCapabilityInput) => ({
  rangeMin: input.rangeMin,
  rangeMax: input.rangeMax,
  rangeUnitId: input.rangeUnitId,
  accuracyClass: input.accuracyClass ?? null,
  expectedIntervalMinutes: input.expectedIntervalMinutes,
})

export const devicePollutantCapabilityRepository: DevicePollutantCapabilityRepository = {
  async listForDevice(deviceId) {
    const res = await http.get<readonly CapabilityDto[]>(
      `/monitoring-devices/${deviceId}/capabilities`,
    )
    const r = unwrap<readonly CapabilityDto[]>(res)
    return r.ok ? Ok(r.value.map(toCapability)) : r
  },
  async getById(id) {
    const res = await http.get<CapabilityDto>(`/capabilities/${id}`)
    const r = unwrap<CapabilityDto>(res)
    return r.ok ? Ok(toCapability(r.value)) : r
  },
  async create(deviceId, input) {
    const res = await http.post<CapabilityDto>(
      `/monitoring-devices/${deviceId}/capabilities`,
      toCreateBody(input),
    )
    const r = unwrap<CapabilityDto>(res)
    return r.ok ? Ok(toCapability(r.value)) : r
  },
  async update(id, input) {
    const res = await http.put<CapabilityDto>(`/capabilities/${id}`, toUpdateBody(input))
    const r = unwrap<CapabilityDto>(res)
    return r.ok ? Ok(toCapability(r.value)) : r
  },
  async delete(id) {
    const res = await http.delete<CapabilityDto>(`/capabilities/${id}`)
    const r = unwrap<CapabilityDto>(res)
    return r.ok ? Ok(toCapability(r.value)) : r
  },
}
