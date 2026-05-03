import type {
  AirEmissionSourceInput,
  EmissionSourceRepository,
  WaterEmissionSourceInput,
} from '@application/emission-source/ports/EmissionSourceRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import { isValidCoordinates } from '@domain/shared/coordinates'
import type { AirEmissionSource, EmissionSource, WaterEmissionSource } from '@domain/emission-source'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'
import { toPageResult } from '@infrastructure/mappers/page-result.mapper'
import type { PageResultDto } from '@infrastructure/dtos/common.dto'

interface EmissionSourceDtoBase {
  readonly id: string
  readonly installationId: string
  readonly code: string
  readonly latitude: number | null
  readonly longitude: number | null
  readonly designFlowRate: number
  readonly createdAt: string
  readonly updatedAt: string | null
  readonly deletedAt: string | null
}

interface AirEmissionSourceDto extends EmissionSourceDtoBase {
  readonly medium: 'Air'
  readonly height: number
  readonly diameter: number
}

interface WaterEmissionSourceDto extends EmissionSourceDtoBase {
  readonly medium: 'Water'
  readonly receiver: string
}

type EmissionSourceDto = AirEmissionSourceDto | WaterEmissionSourceDto

const toCoords = (dto: EmissionSourceDtoBase) =>
  isValidCoordinates({ lat: dto.latitude, lng: dto.longitude }) && dto.latitude !== null && dto.longitude !== null
    ? { lat: dto.latitude, lng: dto.longitude }
    : null

const toEmissionSource = (dto: EmissionSourceDto): EmissionSource => {
  const base = {
    id: Id<'EmissionSource'>(dto.id),
    installationId: Id<'Installation'>(dto.installationId),
    code: dto.code,
    coords: toCoords(dto),
    designFlowRate: dto.designFlowRate,
    createdAt: new Date(dto.createdAt),
    updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : null,
    deletedAt: dto.deletedAt ? new Date(dto.deletedAt) : null,
  }
  if (dto.medium === 'Air') {
    return {
      ...base,
      medium: 'Air',
      stackHeightMeters: dto.height,
      stackDiameterMeters: dto.diameter,
    } satisfies AirEmissionSource
  }
  return {
    ...base,
    medium: 'Water',
    receiver: dto.receiver,
  } satisfies WaterEmissionSource
}

const toAirBody = (input: AirEmissionSourceInput) => ({
  code: input.code,
  latitude: input.lat,
  longitude: input.lng,
  height: input.stackHeightMeters,
  diameter: input.stackDiameterMeters,
  designFlowRate: input.designFlowRate,
})

const toWaterBody = (input: WaterEmissionSourceInput) => ({
  code: input.code,
  latitude: input.lat,
  longitude: input.lng,
  receiver: input.receiver,
  designFlowRate: input.designFlowRate,
})

export const emissionSourceRepository: EmissionSourceRepository = {
  async getPage(filters) {
    const res = await http.get<PageResultDto<EmissionSourceDto>>(
      `/installations/${filters.installationId}/emission-sources`,
      {
        params: {
          type: filters.medium,
          page: filters.page,
          pageSize: filters.pageSize,
          includeDeleted: filters.includeDeleted ? true : undefined,
        },
      },
    )
    const r = unwrap<PageResultDto<EmissionSourceDto>>(res)
    return r.ok ? Ok(toPageResult(r.value, toEmissionSource)) : r
  },
  async getById(id, options) {
    const res = await http.get<EmissionSourceDto>(`/emission-sources/${id}`, {
      params: { includeDeleted: options?.includeDeleted ? true : undefined },
    })
    const r = unwrap<EmissionSourceDto>(res)
    return r.ok ? Ok(toEmissionSource(r.value)) : r
  },
  async createAir(installationId, input) {
    const res = await http.post<EmissionSourceDto>(
      `/installations/${installationId}/emission-sources/air`,
      toAirBody(input),
    )
    const r = unwrap<EmissionSourceDto>(res)
    return r.ok ? Ok(toEmissionSource(r.value) as AirEmissionSource) : r
  },
  async createWater(installationId, input) {
    const res = await http.post<EmissionSourceDto>(
      `/installations/${installationId}/emission-sources/water`,
      toWaterBody(input),
    )
    const r = unwrap<EmissionSourceDto>(res)
    return r.ok ? Ok(toEmissionSource(r.value) as WaterEmissionSource) : r
  },
  async updateAir(id, input) {
    const res = await http.put<EmissionSourceDto>(`/emission-sources/${id}/air`, toAirBody(input))
    const r = unwrap<EmissionSourceDto>(res)
    return r.ok ? Ok(toEmissionSource(r.value) as AirEmissionSource) : r
  },
  async updateWater(id, input) {
    const res = await http.put<EmissionSourceDto>(`/emission-sources/${id}/water`, toWaterBody(input))
    const r = unwrap<EmissionSourceDto>(res)
    return r.ok ? Ok(toEmissionSource(r.value) as WaterEmissionSource) : r
  },
  async delete(id) {
    const res = await http.delete<EmissionSourceDto>(`/emission-sources/${id}`)
    const r = unwrap<EmissionSourceDto>(res)
    return r.ok ? Ok(toEmissionSource(r.value)) : r
  },
  async restore(id) {
    const res = await http.post<EmissionSourceDto>(`/emission-sources/${id}/restore`)
    const r = unwrap<EmissionSourceDto>(res)
    return r.ok ? Ok(toEmissionSource(r.value)) : r
  },
}
