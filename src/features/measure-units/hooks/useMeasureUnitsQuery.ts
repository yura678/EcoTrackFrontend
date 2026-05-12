import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { measureUnitKeys } from '@features/pollutants/keys'

export const useMeasureUnitsQuery = () => {
  const fetch = useUseCase((c) => c.measureUnitRepository.listAll)
  return useQuery({
    queryKey: measureUnitKeys.list,
    queryFn: async () => R.getOrThrow(await fetch()),
    staleTime: 5 * 60_000,
  })
}
