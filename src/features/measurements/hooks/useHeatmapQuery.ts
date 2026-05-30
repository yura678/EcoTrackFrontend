import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { getPollutantHeatmapQuery } from '@application/measurement/queries/get-pollutant-heatmap.query'
import type { HeatmapFilters } from '@application/measurement/ports/MeasurementRepository'
import { Result as R } from '@domain/shared/result'
import { measurementKeys } from '../keys'

export const useHeatmapQuery = (filters: HeatmapFilters | null) => {
  const invoke = useUseCase((c) => getPollutantHeatmapQuery(c.measurementRepository))
  return useQuery({
    queryKey: filters ? measurementKeys.heatmap(filters) : [...measurementKeys.all, 'heatmap', 'idle'],
    queryFn: async () => R.getOrThrow(await invoke(filters!)),
    enabled: filters !== null,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })
}
