import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { getSiteComplianceHeatmapQuery } from '@application/compliance/queries/get-site-compliance-heatmap.query'
import { Result as R } from '@domain/shared/result'
import type { Id } from '@domain/shared'
import { complianceKeys } from '../keys'

export const useSiteComplianceHeatmapQuery = (
  siteId: Id<'Site'> | null,
  pollutantId: Id<'Pollutant'> | null,
) => {
  const invoke = useUseCase((c) => getSiteComplianceHeatmapQuery(c.complianceRepository))
  return useQuery({
    queryKey:
      siteId && pollutantId
        ? complianceKeys.siteHeatmap(siteId, pollutantId)
        : [...complianceKeys.heatmapAll, 'idle'],
    queryFn: async () => R.getOrThrow(await invoke(siteId!, { pollutantId: pollutantId! })),
    enabled: siteId !== null && pollutantId !== null,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })
}
