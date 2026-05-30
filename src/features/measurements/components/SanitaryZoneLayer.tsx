import { useQuery } from '@tanstack/react-query'
import { Circle, Tooltip } from 'react-leaflet'
import { useActiveEnterpriseId } from '@stores/session.store'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'

// Sanitary protection zones are a legal buffer around each site whose radius is regulated.
// Drawn under any markers so they read as a background hint, not a primary visual.
export const SanitaryZoneLayer = () => {
  const enterpriseId = useActiveEnterpriseId()
  const fetchSites = useUseCase((c) => c.siteRepository.listForEnterprise)
  const { data: sites = [] } = useQuery({
    queryKey: ['sites', 'list', enterpriseId],
    queryFn: async () => R.getOrThrow(await fetchSites(enterpriseId!)),
    enabled: enterpriseId !== null,
    staleTime: 60_000,
  })

  return (
    <>
      {sites.map((s) => {
        if (!s.coords || !s.sanitaryZoneRadiusMeters || s.sanitaryZoneRadiusMeters <= 0) return null
        return (
          <Circle
            key={s.id}
            center={[s.coords.lat, s.coords.lng]}
            radius={s.sanitaryZoneRadiusMeters}
            pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.08, weight: 1 }}
          >
            <Tooltip direction="top" sticky>
              {s.name} — sanitary zone {Math.round(s.sanitaryZoneRadiusMeters)} m
            </Tooltip>
          </Circle>
        )
      })}
    </>
  )
}
