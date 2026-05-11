import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useActiveEnterpriseId } from '@stores/session.store'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import { Label } from '@/shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'

interface Props {
  readonly siteId: string
  readonly installationId: string
  readonly onSiteChange: (id: string) => void
  readonly onInstallationChange: (id: string) => void
}

export const InstallationPicker = ({ siteId, installationId, onSiteChange, onInstallationChange }: Props) => {
  const enterpriseId = useActiveEnterpriseId()
  const fetchSites = useUseCase((c) => c.siteRepository.listForEnterprise)
  const fetchInstallations = useUseCase((c) => c.installationRepository.listForSite)
  const [internalSite, setInternalSite] = useState(siteId)

  const sites = useQuery({
    queryKey: ['sites', 'list', enterpriseId],
    queryFn: async () => R.getOrThrow(await fetchSites(enterpriseId!)),
    enabled: enterpriseId !== null,
    staleTime: 60_000,
  })
  const installations = useQuery({
    queryKey: ['installations', 'list', internalSite],
    queryFn: async () => R.getOrThrow(await fetchInstallations(Id<'Site'>(internalSite))),
    enabled: internalSite !== '',
    staleTime: 60_000,
  })

  return (
    <div className="grid grid-cols-2 gap-3 max-w-2xl mb-4">
      <div className="space-y-1">
        <Label>Site</Label>
        <Select
          value={internalSite}
          onValueChange={(v) => {
            setInternalSite(v)
            onSiteChange(v)
            onInstallationChange('')
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Choose site…" />
          </SelectTrigger>
          <SelectContent>
            {(sites.data ?? []).map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label>Installation</Label>
        <Select value={installationId} onValueChange={onInstallationChange} disabled={!internalSite}>
          <SelectTrigger>
            <SelectValue placeholder={internalSite ? 'Choose installation…' : 'Choose site first'} />
          </SelectTrigger>
          <SelectContent>
            {(installations.data ?? []).map((i) => (
              <SelectItem key={i.id} value={i.id}>
                {i.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
