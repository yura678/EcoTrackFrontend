import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { Id } from '@domain/shared'
import { complianceKeys } from '../keys'

// Enterprise-wide per-source compliance heatmap. Tenant is resolved from the JWT, so the only
// input is the pollutant; a null pollutant keeps the query idle.
export const useEnterpriseComplianceHeatmapQuery = (pollutantId: Id<'Pollutant'> | null) => {
  const fetch = useUseCase((c) => c.complianceRepository.getEnterpriseHeatmap)
  return useQuery({
    queryKey: pollutantId
      ? complianceKeys.enterpriseHeatmap(pollutantId)
      : [...complianceKeys.heatmapAll, 'idle-enterprise'],
    queryFn: async () => R.getOrThrow(await fetch({ pollutantId: pollutantId! })),
    enabled: pollutantId !== null,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })
}
