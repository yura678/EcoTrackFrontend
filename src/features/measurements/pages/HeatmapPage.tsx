import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import { PageHeader } from '@/shared/layout/PageHeader'
import { LoadingState } from '@/shared/feedback/LoadingState'
import { EmptyState } from '@/shared/feedback/EmptyState'
import { useSearchParamsState } from '@/shared/hooks/useSearchParamsState'
import type { Coordinates } from '@domain/shared'
import { Id as IdOf } from '@domain/shared/id'
import { usePollutantsQuery } from '@features/pollutants/hooks/usePollutantsQuery'
import { useMeasureUnitsQuery } from '@features/measure-units/hooks/useMeasureUnitsQuery'
import { useHeatmapQuery } from '../hooks/useHeatmapQuery'
import { useHeatmapScaleQuery } from '../hooks/useHeatmapScaleQuery'
import { useComplianceHeatmapForScope } from '../hooks/useComplianceHeatmapForScope'
import { useComplianceAggregatesForScope } from '../hooks/useComplianceAggregatesForScope'
import { HeatmapMap, type ViewportState } from '../components/HeatmapMap'
import { HeatLayer } from '../components/HeatLayer'
import { IntensityMarkerLayer } from '../components/IntensityMarkerLayer'
import { ComplianceMarkerLayer } from '../components/ComplianceMarkerLayer'
import { SanitaryZoneLayer } from '../components/SanitaryZoneLayer'
import { MassFlowMarkerLayer } from '../components/MassFlowMarkerLayer'
import { HeatmapLegend } from '../components/HeatmapLegend'
import { MapLayerPanel, type LayerId } from '../components/MapLayerPanel'
import { HeatmapTimeSlider, type TimeWindow } from '../components/HeatmapTimeSlider'
import {
  HeatmapFilters,
  defaultHeatmapFilters,
  type HeatmapFilterValues,
} from '../components/HeatmapFilters'
import { ComplianceScopePicker, type ComplianceScope } from '../components/ComplianceScopePicker'
import type { AggregationFunc } from '@domain/measurement'
import { percentile } from '@/shared/lib/heatmap-gradient'

const UA_CENTER: Coordinates = { lat: 49.0, lng: 31.0 }
const DEFAULT_ZOOM = 6
const CLUSTER_THRESHOLD = 200
const LAYERS_DEFAULT = 'intensity,compliance'
const ALL_LAYERS: readonly LayerId[] = ['intensity', 'compliance', 'sanitaryZones', 'massFlow']

const parseAggregation = (v: string | null): AggregationFunc => {
  if (v === 'Max' || v === 'Min' || v === 'Sum' || v === 'P95') return v
  return 'Average'
}

const parseScope = (v: string | null): ComplianceScope =>
  v === 'site' ? 'site' : v === 'enterprise' ? 'enterprise' : 'installation'

const parseLayers = (s: string): readonly LayerId[] =>
  s.split(',').filter((x): x is LayerId => (ALL_LAYERS as readonly string[]).includes(x))

type ParsedFilters = HeatmapFilterValues & {
  scope: ComplianceScope
  scopeId: string
  siteFilter: string
  layers: string
}

const parse = (sp: URLSearchParams): ParsedFilters => {
  const def = defaultHeatmapFilters()
  return {
    pollutantId: sp.get('pollutantId') ?? null,
    from: sp.get('from') ? new Date(sp.get('from')!) : def.from,
    to: sp.get('to') ? new Date(sp.get('to')!) : def.to,
    aggregation: parseAggregation(sp.get('aggregation')),
    scope: parseScope(sp.get('scope')),
    scopeId: sp.get('scopeId') ?? '',
    siteFilter: sp.get('siteFilter') ?? '',
    layers: sp.get('layers') ?? LAYERS_DEFAULT,
  }
}

export default function HeatmapPage() {
  const [filters, setFilters] = useSearchParamsState(parse)
  const { data: pollutants = [], isLoading: pollutantsLoading } = usePollutantsQuery()
  const { data: measureUnits = [] } = useMeasureUnitsQuery()
  const [selectedSource, setSelectedSource] = useState<string | null>(null)
  const [timeWindow, setTimeWindow] = useState<TimeWindow | null>(null)
  const [viewport, setViewport] = useState<ViewportState | null>(null)
  const viewportTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const effectiveFrom = timeWindow?.from ?? filters.from
  const effectiveTo = timeWindow?.to ?? filters.to

  // Debounce viewport pushes so a long pan doesn't fire a request per pixel. moveend
  // already fires once per gesture but a fast slider trip can still produce 3-4 in a row.
  const handleViewportChange = useCallback((next: ViewportState) => {
    if (viewportTimer.current) clearTimeout(viewportTimer.current)
    viewportTimer.current = setTimeout(() => setViewport(next), 300)
  }, [])

  useEffect(
    () => () => {
      if (viewportTimer.current) clearTimeout(viewportTimer.current)
    },
    [],
  )

  const enabledLayers = useMemo(() => parseLayers(filters.layers), [filters.layers])
  const showIntensity = enabledLayers.includes('intensity')
  const showCompliance = enabledLayers.includes('compliance')
  const showSanitary = enabledLayers.includes('sanitaryZones')
  const showMassFlow = enabledLayers.includes('massFlow')

  const pollutantId = filters.pollutantId ? IdOf<'Pollutant'>(filters.pollutantId) : null

  // Scope narrows intensity, compliance and mass-flow alike: Installation → that installation,
  // Site → every installation of the site, Enterprise → the whole tenant (no id).
  const intensityFilters = useMemo(
    () =>
      showIntensity && filters.pollutantId
        ? {
            pollutantId: IdOf<'Pollutant'>(filters.pollutantId),
            from: effectiveFrom,
            to: effectiveTo,
            aggregation: filters.aggregation,
            bbox: viewport?.bbox,
            installationId:
              filters.scope === 'installation' && filters.scopeId
                ? IdOf<'Installation'>(filters.scopeId)
                : undefined,
            siteId:
              filters.scope === 'site' && filters.scopeId
                ? IdOf<'Site'>(filters.scopeId)
                : undefined,
          }
        : null,
    [
      showIntensity,
      filters.pollutantId,
      filters.scope,
      filters.scopeId,
      effectiveFrom,
      effectiveTo,
      filters.aggregation,
      viewport?.bbox,
    ],
  )

  const intensity = useHeatmapQuery(intensityFilters)

  // Colour-scale ceiling — same filters as intensity minus bbox, so it stays constant while
  // the user pans/zooms (its query key has no viewport) but still tracks the chosen scope.
  const scaleFilters = useMemo(
    () =>
      showIntensity && filters.pollutantId
        ? {
            pollutantId: IdOf<'Pollutant'>(filters.pollutantId),
            from: effectiveFrom,
            to: effectiveTo,
            aggregation: filters.aggregation,
            installationId:
              filters.scope === 'installation' && filters.scopeId
                ? IdOf<'Installation'>(filters.scopeId)
                : undefined,
            siteId:
              filters.scope === 'site' && filters.scopeId
                ? IdOf<'Site'>(filters.scopeId)
                : undefined,
          }
        : null,
    [
      showIntensity,
      filters.pollutantId,
      filters.scope,
      filters.scopeId,
      effectiveFrom,
      effectiveTo,
      filters.aggregation,
    ],
  )
  const scale = useHeatmapScaleQuery(scaleFilters)
  const scaleMax = scale.data ?? undefined

  const compliance = useComplianceHeatmapForScope(
    filters.scope,
    filters.scopeId,
    pollutantId,
    showCompliance,
  )
  const compliancePoints = compliance.data
  const complianceFetching = compliance.isFetching

  const massFlow = useComplianceAggregatesForScope(
    filters.scope,
    filters.scopeId,
    pollutantId,
    showMassFlow,
  )

  const intensityTicks = useMemo(() => {
    const data = intensity.data
    if (!data || data.length === 0) return undefined
    // HeatLayer normalizes colour as value / ceiling (clipped to 1.0), so the gradient is a
    // linear 0 → ceiling scale and the middle tick sits at 50% of the bar (ceiling / 2).
    // Ceiling is the stable global scaleMax; fall back to per-viewport p98 only while the
    // scale query is still loading so the legend isn't blank on the first frame.
    const ceiling = scaleMax ?? percentile(data.map((p) => p.value), 0.98)
    const unit = measureUnits.find((u) => u.id === data[0].unitId)?.symbol
    return { low: '0', mid: (ceiling / 2).toFixed(2), high: ceiling.toFixed(2), unit }
  }, [intensity.data, scaleMax, measureUnits])

  // Skip auto fit-bounds once the user has started panning/zooming — otherwise every
  // viewport-scoped refetch would yank the map back onto its own (smaller) result set.
  const mapBounds = useMemo(() => {
    if (viewport) return undefined
    const coords: Coordinates[] = []
    if (showIntensity && intensity.data) coords.push(...intensity.data.map((p) => p.coords))
    if (showCompliance && compliancePoints)
      coords.push(...compliancePoints.map((p) => p.coords))
    if (coords.length === 0) return undefined
    return L.latLngBounds(coords.map((c) => [c.lat, c.lng]))
  }, [viewport, showIntensity, intensity.data, showCompliance, compliancePoints])

  const handleFilterChange = useCallback(
    (next: Partial<HeatmapFilterValues>) => {
      setFilters({
        pollutantId: next.pollutantId ?? filters.pollutantId,
        from: next.from ?? filters.from,
        to: next.to ?? filters.to,
        aggregation: next.aggregation ?? filters.aggregation,
      })
      // Drop any active time-slider window when the underlying filters move — the slider's
      // steps were computed against the previous range and would point at the wrong instant.
      setTimeWindow(null)
      // Reset the user-chosen viewport so the next render fits to the new dataset rather
      // than staying stuck on the previous pollutant's geographic extent.
      setViewport(null)
    },
    [filters, setFilters],
  )

  const toggleLayer = useCallback(
    (id: LayerId, on: boolean) => {
      const next = on
        ? Array.from(new Set([...enabledLayers, id]))
        : enabledLayers.filter((x) => x !== id)
      setFilters({ layers: next.join(',') })
    },
    [enabledLayers, setFilters],
  )

  const intensityFirstLoad = showIntensity && intensity.isLoading && !intensity.data
  const isFirstLoad = pollutantsLoading || intensityFirstLoad
  const anyFetching =
    (showIntensity && intensity.isFetching) ||
    (showCompliance && complianceFetching) ||
    (showMassFlow && massFlow.isFetching)
  // Enterprise needs no id; site/installation must pick one before compliance can resolve.
  const complianceScopeMissing =
    showCompliance && filters.scope !== 'enterprise' && !filters.scopeId
  const showScopePicker = showIntensity || showCompliance || showMassFlow

  return (
    <>
      <PageHeader
        title="Emissions map"
        description="Visualize pollutant intensity and compliance status across emission sources"
      />
      <HeatmapFilters value={filters} onChange={handleFilterChange} pollutants={pollutants} />
      {showScopePicker ? (
        <ComplianceScopePicker
          scope={filters.scope}
          scopeId={filters.scopeId}
          siteFilter={filters.siteFilter}
          onScopeChange={(scope) => setFilters({ scope, scopeId: '', siteFilter: '' })}
          onScopeIdChange={(scopeId) => setFilters({ scopeId })}
          onSiteFilterChange={(siteFilter) => setFilters({ siteFilter, scopeId: '' })}
        />
      ) : null}
      <div className="grid grid-cols-1 lg:grid-cols-[200px_1fr_220px] gap-4">
        <MapLayerPanel
          enabled={enabledLayers}
          onToggle={toggleLayer}
          disabled={
            complianceScopeMissing
              ? { compliance: 'Pick a site or installation below' }
              : undefined
          }
        />
        <div>
          {isFirstLoad ? (
            <LoadingState />
          ) : (showIntensity || showCompliance) && !filters.pollutantId ? (
            <EmptyState
              title="Choose a pollutant"
              description="Pick a pollutant and date range to render intensity and compliance layers."
            />
          ) : enabledLayers.length === 0 ? (
            <EmptyState
              title="No layers enabled"
              description="Enable at least one layer on the left to render the map."
            />
          ) : (
            <div className="relative">
              {anyFetching ? (
                <div className="absolute inset-x-0 top-0 z-[1000] h-0.5 bg-primary/60 animate-pulse" />
              ) : null}
              <HeatmapMap
                center={UA_CENTER}
                zoom={DEFAULT_ZOOM}
                bounds={mapBounds}
                onViewportChange={showIntensity ? handleViewportChange : undefined}
              >
                {showSanitary ? <SanitaryZoneLayer /> : null}
                {showIntensity ? (
                  <>
                    <HeatLayer points={intensity.data ?? []} scaleMax={scaleMax} />
                    <IntensityMarkerLayer
                      points={intensity.data ?? []}
                      measureUnits={measureUnits}
                    />
                  </>
                ) : null}
                {showCompliance && (filters.scope === 'enterprise' || filters.scopeId) ? (
                  (compliancePoints?.length ?? 0) > CLUSTER_THRESHOLD ? (
                    <MarkerClusterGroup chunkedLoading>
                      <ComplianceMarkerLayer
                        points={compliancePoints ?? []}
                        onMarkerClick={(p) => setSelectedSource(p.emissionSourceId)}
                      />
                    </MarkerClusterGroup>
                  ) : (
                    <ComplianceMarkerLayer
                      points={compliancePoints ?? []}
                      onMarkerClick={(p) => setSelectedSource(p.emissionSourceId)}
                    />
                  )
                ) : null}
                {showMassFlow && filters.pollutantId ? (
                  <MassFlowMarkerLayer points={massFlow.data} />
                ) : null}
              </HeatmapMap>
              {showIntensity && filters.pollutantId ? (
                <HeatmapTimeSlider
                  key={`${filters.from.toISOString()}-${filters.to.toISOString()}`}
                  from={filters.from}
                  to={filters.to}
                  value={timeWindow}
                  onChange={setTimeWindow}
                />
              ) : null}
            </div>
          )}
        </div>
        <div className="space-y-3">
          {showIntensity ? (
            <HeatmapLegend mode="intensity" intensityTicks={intensityTicks} />
          ) : null}
          {showCompliance ? <HeatmapLegend mode="severity" /> : null}
        </div>
      </div>
      {selectedSource ? (
        <p className="text-xs text-muted-foreground mt-2">Selected source: {selectedSource}</p>
      ) : null}
    </>
  )
}
