import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { HeatmapScaleFilters } from '@application/measurement/ports/MeasurementRepository'
import { measurementKeys } from '../keys'

// Global colour-scale ceiling for the intensity heatmap. Its query key carries no bbox, so
// it is fetched once per (pollutant, range, aggregation) and stays cached across pan/zoom —
// that is what keeps map colours stable as the viewport changes.
export const useHeatmapScaleQuery = (filters: HeatmapScaleFilters | null) => {
  const fetch = useUseCase((c) => c.measurementRepository.getHeatmapScale)
  return useQuery({
    queryKey: filters
      ? measurementKeys.heatmapScale(filters)
      : [...measurementKeys.all, 'heatmap-scale', 'idle'],
    queryFn: async () => R.getOrThrow(await fetch(filters!)),
    enabled: filters !== null,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })
}
