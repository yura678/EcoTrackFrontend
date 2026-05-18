import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { MeasurementSummaryFilters } from '@application/measurement/ports/MeasurementRepository'
import { measurementKeys } from '../keys'

export const useMeasurementsSummaryQuery = (filters: MeasurementSummaryFilters | null) => {
  const fetch = useUseCase((c) => c.measurementRepository.getSummary)
  return useQuery({
    queryKey: filters
      ? measurementKeys.summary(filters)
      : [...measurementKeys.all, 'summary', 'idle'],
    queryFn: async () => R.getOrThrow(await fetch(filters!)),
    enabled: filters !== null,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  })
}
