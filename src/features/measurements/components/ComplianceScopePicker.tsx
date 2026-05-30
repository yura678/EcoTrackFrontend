import { useQuery } from '@tanstack/react-query'
import { useActiveEnterpriseId } from '@stores/session.store'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import { Label } from '@/shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'

export type ComplianceScope = 'enterprise' | 'installation' | 'site'

interface Props {
  readonly scope: ComplianceScope
  readonly scopeId: string
  readonly siteFilter: string
  readonly onScopeChange: (scope: ComplianceScope) => void
  readonly onScopeIdChange: (id: string) => void
  readonly onSiteFilterChange: (id: string) => void
}

export const ComplianceScopePicker = ({
  scope,
  scopeId,
  siteFilter,
  onScopeChange,
  onScopeIdChange,
  onSiteFilterChange,
}: Props) => {
  const enterpriseId = useActiveEnterpriseId()
  const fetchSites = useUseCase((c) => c.siteRepository.listForEnterprise)
  const fetchInstallations = useUseCase((c) => c.installationRepository.listForSite)

  const sites = useQuery({
    queryKey: ['sites', 'list', enterpriseId],
    queryFn: async () => R.getOrThrow(await fetchSites(enterpriseId!)),
    enabled: enterpriseId !== null,
    staleTime: 60_000,
  })

  // In scope=site mode the displayed site IS the URL-state scopeId; otherwise it's a
  // separate filter that scopes the installation list (lifted to the parent so other
  // layers — e.g. mass-flow — can read it).
  const activeSite = scope === 'site' ? scopeId : siteFilter

  const installations = useQuery({
    queryKey: ['installations', 'list', activeSite],
    queryFn: async () => R.getOrThrow(await fetchInstallations(Id<'Site'>(activeSite))),
    enabled: scope === 'installation' && activeSite !== '',
    staleTime: 60_000,
  })

  const siteOptions = sites.data ?? []
  const installationOptions = installations.data ?? []

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
      <div className="space-y-1">
        <Label>Scope</Label>
        <Select value={scope} onValueChange={(v) => onScopeChange(v as ComplianceScope)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="enterprise">Enterprise</SelectItem>
            <SelectItem value="site">Site</SelectItem>
            <SelectItem value="installation">Installation</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {scope !== 'enterprise' ? (
        <div className="space-y-1">
          <Label>Site</Label>
          <Select
            value={activeSite}
            onValueChange={(v) => {
              if (scope === 'site') {
                onScopeIdChange(v)
              } else {
                // Single call — useSearchParamsState batches a Partial<T> into one URL
                // write, but back-to-back invocations both read a stale snapshot and
                // clobber each other.
                onSiteFilterChange(v)
              }
            }}
            disabled={enterpriseId === null || sites.isLoading}
          >
            <SelectTrigger>
              <SelectValue placeholder={sites.isLoading ? 'Loading…' : 'Choose site…'} />
            </SelectTrigger>
            <SelectContent>
              {siteOptions.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {scope === 'installation' ? (
        <div className="space-y-1">
          <Label>Installation</Label>
          <Select
            value={scopeId}
            onValueChange={onScopeIdChange}
            disabled={activeSite === '' || installations.isLoading}
          >
            <SelectTrigger>
              <SelectValue
                placeholder={
                  activeSite === ''
                    ? 'Choose site first'
                    : installations.isLoading
                      ? 'Loading…'
                      : 'Choose installation…'
                }
              />
            </SelectTrigger>
            <SelectContent>
              {installationOptions.map((i) => (
                <SelectItem key={i.id} value={i.id}>
                  {i.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
    </div>
  )
}
