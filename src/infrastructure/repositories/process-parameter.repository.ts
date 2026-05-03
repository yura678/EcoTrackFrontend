import type { ProcessParameterRepository } from '@application/process-parameter/ports/ProcessParameterRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { ProcessParameterLatest, ProcessParameterPoint, ProcessParameterType } from '@domain/monitoring'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'

interface PointDto {
  readonly bucketStart: string
  readonly value: number | null
  readonly unitId: string
  readonly totalPointsCount: number
  readonly validPointsCount: number
}
interface LatestDto {
  readonly emissionSourceId: string
  readonly parameterType: ProcessParameterType
  readonly value: number
  readonly unitId: string
  readonly lastSeenAt: string
}

const toPoint = (dto: PointDto): ProcessParameterPoint => ({
  bucketStart: new Date(dto.bucketStart),
  value: dto.value,
  unitId: Id<'MeasureUnit'>(dto.unitId),
  totalPointsCount: dto.totalPointsCount,
  validPointsCount: dto.validPointsCount,
})
const toLatest = (dto: LatestDto): ProcessParameterLatest => ({
  emissionSourceId: Id<'EmissionSource'>(dto.emissionSourceId),
  parameterType: dto.parameterType,
  value: dto.value,
  unitId: Id<'MeasureUnit'>(dto.unitId),
  observedAt: new Date(dto.lastSeenAt),
})

export const processParameterRepository: ProcessParameterRepository = {
  async getTimeseries(filters) {
    const res = await http.get<readonly PointDto[]>('/process-parameters/timeseries', {
      params: {
        emissionSourceId: filters.emissionSourceId,
        parameterType: filters.parameterType,
        from: filters.from.toISOString(),
        to: filters.to.toISOString(),
        window: filters.window,
      },
    })
    const r = unwrap<readonly PointDto[]>(res)
    return r.ok ? Ok(r.value.map(toPoint)) : r
  },
  async getLatest(filters) {
    const res = await http.get<readonly LatestDto[]>('/process-parameters/latest', {
      params: {
        emissionSourceId: filters.emissionSourceId,
        parameterTypes: filters.parameterTypes,
      },
    })
    const r = unwrap<readonly LatestDto[]>(res)
    return r.ok ? Ok(r.value.map(toLatest)) : r
  },
}
