import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { TimeSeriesFilters } from '@application/measurement/ports/MeasurementRepository'
import { measurementKeys } from '../keys'

export const useTimeSeriesQuery = (filters: TimeSeriesFilters | null) => {
  const fetch = useUseCase((c) => c.measurementRepository.getTimeSeries)
  return useQuery({
    queryKey: filters
      ? [
          ...measurementKeys.all,
          'timeseries',
          filters.pollutantId,
          filters.emissionSourceId,
          filters.from.toISOString(),
          filters.to.toISOString(),
          filters.window,
          filters.aggregation,
        ]
      : [...measurementKeys.all, 'timeseries', 'idle'],
    queryFn: async () => R.getOrThrow(await fetch(filters!)),
    enabled: filters !== null,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  })
}
