import type { Id, Result } from '@domain/shared'
import type { AveragingWindow } from '@domain/measurement'
import type { ProcessParameterLatest, ProcessParameterPoint, ProcessParameterType } from '@domain/monitoring'

export interface ProcessParameterTimeseriesFilters {
  readonly emissionSourceId: Id<'EmissionSource'>
  readonly parameterType: ProcessParameterType
  readonly from: Date
  readonly to: Date
  readonly window: AveragingWindow
}

export interface ProcessParameterLatestFilters {
  readonly emissionSourceId: Id<'EmissionSource'>
  readonly parameterTypes?: readonly ProcessParameterType[]
}

export interface ProcessParameterRepository {
  getTimeseries(filters: ProcessParameterTimeseriesFilters): Promise<Result<readonly ProcessParameterPoint[]>>
  getLatest(filters: ProcessParameterLatestFilters): Promise<Result<readonly ProcessParameterLatest[]>>
}
