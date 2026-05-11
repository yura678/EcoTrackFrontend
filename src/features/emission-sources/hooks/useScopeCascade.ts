import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { useActiveEnterpriseId } from '@stores/session.store'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'

// Shared Site → Installation → Source cascade. Each level's query is gated on the parent
// selection, so installations load once a site is picked and sources once an installation is.
// The measurements, compliance-events, and audit filters all need this exact dependent-fetch
// logic but render it differently (optional vs required source, "Any" sentinels, RHF fields) —
// so only the data lives here; presentation stays in each consumer.
export const useScopeCascade = (siteId: string, installationId: string) => {
  const enterpriseId = useActiveEnterpriseId()
  const fetchSites = useUseCase((c) => c.siteRepository.listForEnterprise)
  const fetchInstallations = useUseCase((c) => c.installationRepository.listForSite)
  const fetchSources = useUseCase((c) => c.emissionSourceRepository.getPage)

  const sites = useQuery({
    queryKey: ['sites', 'list', enterpriseId],
    queryFn: async () => R.getOrThrow(await fetchSites(enterpriseId!)),
    enabled: enterpriseId !== null,
    staleTime: 60_000,
  })
  const installations = useQuery({
    queryKey: ['installations', 'list', siteId],
    queryFn: async () => R.getOrThrow(await fetchInstallations(Id<'Site'>(siteId))),
    enabled: siteId !== '',
    staleTime: 60_000,
  })
  const sources = useQuery({
    queryKey: ['emission-sources', 'list', 'all', installationId],
    queryFn: async () =>
      R.getOrThrow(
        await fetchSources({
          installationId: Id<'Installation'>(installationId),
          page: 1,
          pageSize: 200,
        }),
      ),
    enabled: installationId !== '',
    staleTime: 60_000,
  })

  return { enterpriseId, sites, installations, sources }
}
