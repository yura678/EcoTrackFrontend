import { Id as IdOf } from '@domain/shared/id'
import type { Id } from '@domain/shared'
import type { ComplianceHeatmapPoint } from '@domain/compliance'
import type { ComplianceScope } from '../components/ComplianceScopePicker'
import { useInstallationComplianceHeatmapQuery } from './useInstallationComplianceHeatmapQuery'
import { useSiteComplianceHeatmapQuery } from './useSiteComplianceHeatmapQuery'
import { useEnterpriseComplianceHeatmapQuery } from './useEnterpriseComplianceHeatmapQuery'

interface ScopedResult {
  readonly data: readonly ComplianceHeatmapPoint[] | undefined
  readonly isFetching: boolean
}

// Per-source compliance heatmap for the active scope. All three scope queries are declared
// (only the active one is enabled via its null gate), so the page stays scope-agnostic and the
// rules of hooks are respected.
export const useComplianceHeatmapForScope = (
  scope: ComplianceScope,
  scopeId: string,
  pollutantId: Id<'Pollutant'> | null,
  enabled: boolean,
): ScopedResult => {
  const installation = useInstallationComplianceHeatmapQuery(
    enabled && scope === 'installation' && scopeId ? IdOf<'Installation'>(scopeId) : null,
    pollutantId,
  )
  const site = useSiteComplianceHeatmapQuery(
    enabled && scope === 'site' && scopeId ? IdOf<'Site'>(scopeId) : null,
    pollutantId,
  )
  const enterprise = useEnterpriseComplianceHeatmapQuery(
    enabled && scope === 'enterprise' ? pollutantId : null,
  )

  const active = scope === 'installation' ? installation : scope === 'site' ? site : enterprise
  return { data: active.data, isFetching: active.isFetching }
}
