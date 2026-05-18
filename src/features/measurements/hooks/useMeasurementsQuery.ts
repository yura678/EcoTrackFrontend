import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { MeasurementsPageFilters } from '@application/measurement/ports/MeasurementRepository'
import { measurementKeys } from '../keys'

export const useMeasurementsQuery = (filters: MeasurementsPageFilters | null) => {
  const fetch = useUseCase((c) => c.measurementRepository.getPage)
  return useQuery({
    queryKey: filters ? measurementKeys.page(filters) : [...measurementKeys.all, 'page', 'idle'],
    queryFn: async () => R.getOrThrow(await fetch(filters!)),
    enabled: filters !== null,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  })
}
