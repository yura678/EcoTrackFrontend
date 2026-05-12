import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'

export const useSectorsQuery = () => {
  const fetch = useUseCase((c) => c.sectorRepository.listAll)
  return useQuery({
    queryKey: ['sectors', 'list'],
    queryFn: async () => R.getOrThrow(await fetch()),
    staleTime: 5 * 60_000,
  })
}
