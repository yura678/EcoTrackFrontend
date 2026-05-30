import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id as IdOf } from '@domain/shared/id'
import type { Id } from '@domain/shared'
import type { ComplianceAggregatePoint } from '@domain/compliance'
import type { ComplianceScope } from '../components/ComplianceScopePicker'
import { complianceKeys } from '../keys'

interface ScopedResult {
  readonly data: readonly ComplianceAggregatePoint[]
  readonly isFetching: boolean
}

// Installation-level MassFlow/AnnualLoad aggregates for the active scope. Mirrors
// useComplianceHeatmapForScope: all three scope queries are declared, only the active one runs.
export const useComplianceAggregatesForScope = (
  scope: ComplianceScope,
  scopeId: string,
  pollutantId: Id<'Pollutant'> | null,
  enabled: boolean,
): ScopedResult => {
  const fetchInstallation = useUseCase((c) => c.complianceRepository.getInstallationAggregates)
  const fetchSite = useUseCase((c) => c.complianceRepository.getSiteAggregates)
  const fetchEnterprise = useUseCase((c) => c.complianceRepository.getEnterpriseAggregates)

  const installationId = scope === 'installation' && scopeId ? IdOf<'Installation'>(scopeId) : null
  const siteId = scope === 'site' && scopeId ? IdOf<'Site'>(scopeId) : null
  const ready = enabled && pollutantId !== null

  const installation = useQuery({
    queryKey:
      installationId && pollutantId
        ? complianceKeys.installationAggregates(installationId, pollutantId)
        : ['compliance', 'aggregates', 'idle-installation'],
    queryFn: async () =>
      R.getOrThrow(await fetchInstallation(installationId!, { pollutantId: pollutantId! })),
    enabled: ready && installationId !== null,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })
  const site = useQuery({
    queryKey:
      siteId && pollutantId
        ? complianceKeys.siteAggregates(siteId, pollutantId)
        : ['compliance', 'aggregates', 'idle-site'],
    queryFn: async () => R.getOrThrow(await fetchSite(siteId!, { pollutantId: pollutantId! })),
    enabled: ready && siteId !== null,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })
  const enterprise = useQuery({
    queryKey: pollutantId
      ? complianceKeys.enterpriseAggregates(pollutantId)
      : ['compliance', 'aggregates', 'idle-enterprise'],
    queryFn: async () => R.getOrThrow(await fetchEnterprise({ pollutantId: pollutantId! })),
    enabled: ready && scope === 'enterprise',
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })

  const active = scope === 'installation' ? installation : scope === 'site' ? site : enterprise
  return { data: active.data ?? [], isFetching: active.isFetching }
}
