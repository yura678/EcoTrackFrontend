import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { pollutantKeys } from '../keys'

export const usePollutantsQuery = () => {
  const fetch = useUseCase((c) => c.pollutantRepository.listAll)
  return useQuery({
    queryKey: pollutantKeys.list,
    queryFn: async () => R.getOrThrow(await fetch()),
    staleTime: 5 * 60_000,
  })
}
