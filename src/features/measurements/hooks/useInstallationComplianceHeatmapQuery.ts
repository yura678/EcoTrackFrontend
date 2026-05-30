import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { getInstallationComplianceHeatmapQuery } from '@application/compliance/queries/get-installation-compliance-heatmap.query'
import { Result as R } from '@domain/shared/result'
import type { Id } from '@domain/shared'
import { complianceKeys } from '../keys'

export const useInstallationComplianceHeatmapQuery = (
  installationId: Id<'Installation'> | null,
  pollutantId: Id<'Pollutant'> | null,
) => {
  const invoke = useUseCase((c) => getInstallationComplianceHeatmapQuery(c.complianceRepository))
  return useQuery({
    queryKey:
      installationId && pollutantId
        ? complianceKeys.installationHeatmap(installationId, pollutantId)
        : [...complianceKeys.heatmapAll, 'idle'],
    queryFn: async () => R.getOrThrow(await invoke(installationId!, { pollutantId: pollutantId! })),
    enabled: installationId !== null && pollutantId !== null,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })
}
