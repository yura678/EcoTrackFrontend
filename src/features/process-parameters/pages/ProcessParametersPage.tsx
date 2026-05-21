import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { formatDistanceToNow } from 'date-fns'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { ProcessParameterPoint, ProcessParameterType } from '@domain/monitoring'
import { PROCESS_PARAMETER_TYPE_LABELS } from '@domain/monitoring'
import type { AveragingWindow } from '@domain/measurement'
import { AVERAGING_WINDOW_LABELS } from '@domain/compliance/labels'
import { PageHeader } from '@/shared/layout/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Label } from '@/shared/ui/label'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/feedback/EmptyState'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select'
import { useScopeCascade } from '@features/emission-sources/hooks/useScopeCascade'
import { useMeasureUnitsQuery } from '@features/measure-units/hooks/useMeasureUnitsQuery'
import MeasurementsChart from '@features/measurements/components/MeasurementsChart'

const PARAM_TYPES: readonly ProcessParameterType[] = [
  'StackTemperature',
  'StackPressure',
  'O2Content',
  'MoistureContent',
  'VolumetricFlow',
  'Velocity',
]
// Windows that make sense for the backend's ≤31-day timeseries range.
const TREND_WINDOWS: readonly AveragingWindow[] = ['Minute10', 'HalfHour', 'Hour1', 'Hour24']

const num = (v: number): string => v.toFixed(2).replace(/\.?0+$/, '')

export default function ProcessParametersPage() {
  const [siteId, setSiteId] = useState('')
  const [installationId, setInstallationId] = useState('')
  const [sourceId, setSourceId] = useState('')
  const { enterpriseId, sites, installations, sources } = useScopeCascade(siteId, installationId)

  const { data: units = [] } = useMeasureUnitsQuery()
  const unitSymbols = useMemo(() => new Map(units.map((u) => [u.id, u.symbol])), [units])

  const fetchLatest = useUseCase((c) => c.processParameterRepository.getLatest)
  const latest = useQuery({
    queryKey: ['process-parameters', 'latest', sourceId],
    queryFn: async () =>
      R.getOrThrow(await fetchLatest({ emissionSourceId: Id<'EmissionSource'>(sourceId) })),
    enabled: sourceId !== '',
    staleTime: 15_000,
  })

  const [paramType, setParamType] = useState<ProcessParameterType>('StackTemperature')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [windowSize, setWindowSize] = useState<AveragingWindow>('Hour1')

  const trendReady = sourceId !== '' && from !== '' && to !== '' && new Date(from) < new Date(to)
  const fetchTimeseries = useUseCase((c) => c.processParameterRepository.getTimeseries)
  const trend = useQuery({
    queryKey: ['process-parameters', 'timeseries', sourceId, paramType, from, to, windowSize],
    queryFn: async () =>
      R.getOrThrow(
        await fetchTimeseries({
          emissionSourceId: Id<'EmissionSource'>(sourceId),
          parameterType: paramType,
          from: new Date(from),
          to: new Date(to),
          window: windowSize,
        }),
      ),
    enabled: trendReady,
    staleTime: 30_000,
  })

  // The timeseries returns null-valued buckets (no valid samples); drop them for the chart.
  const chartPoints = useMemo(
    () =>
      (trend.data ?? []).filter(
        (p): p is ProcessParameterPoint & { value: number } => p.value !== null,
      ),
    [trend.data],
  )
  const trendUnitSymbol =
    chartPoints.length > 0 ? (unitSymbols.get(chartPoints[0].unitId) ?? null) : null

  return (
    <>
      <PageHeader
        title="Process parameters"
        description="Latest values of process parameters (temperature, pressure, O₂, flow)"
      />

      <Card className="mb-4">
        <CardHeader>
          <CardTitle>Source</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="space-y-2">
              <Label>Site</Label>
              <Select
                value={siteId}
                onValueChange={(v) => {
                  setSiteId(v)
                  setInstallationId('')
                  setSourceId('')
                }}
                disabled={enterpriseId === null || sites.isLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={sites.isLoading ? 'Loading…' : 'Choose site…'} />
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
            <div className="space-y-2">
              <Label>Installation</Label>
              <Select
                value={installationId}
                onValueChange={(v) => {
                  setInstallationId(v)
                  setSourceId('')
                }}
                disabled={siteId === '' || installations.isLoading}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      siteId === ''
                        ? 'Choose site first'
                        : installations.isLoading
                          ? 'Loading…'
                          : 'Choose installation…'
                    }
                  />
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
            <div className="space-y-2">
              <Label>Emission source</Label>
              <Select
                value={sourceId}
                onValueChange={setSourceId}
                disabled={installationId === '' || sources.isLoading}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      installationId === ''
                        ? 'Choose installation first'
                        : sources.isLoading
                          ? 'Loading…'
                          : 'Choose source…'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {(sources.data?.items ?? []).map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.code} ({s.medium})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {sourceId === '' ? (
        <EmptyState
          title="Pick a source"
          description="Choose a site, installation and emission source to read its latest process parameters."
        />
      ) : (
        <>
          {latest.isLoading ? (
            <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (latest.data?.length ?? 0) === 0 ? (
            <EmptyState
              title="No process parameters"
              description="This source hasn't reported any process parameters yet."
            />
          ) : (
            <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(latest.data ?? []).map((p) => (
                <Card key={p.parameterType}>
                  <CardContent className="space-y-1 p-4">
                    <div className="text-sm text-muted-foreground">
                      {PROCESS_PARAMETER_TYPE_LABELS[p.parameterType]}
                    </div>
                    <div className="text-2xl font-semibold tabular-nums">
                      {num(p.value)}{' '}
                      <span className="text-base font-normal text-muted-foreground">
                        {unitSymbols.get(p.unitId) ?? ''}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground" title={p.observedAt.toISOString()}>
                      {formatDistanceToNow(p.observedAt, { addSuffix: true })}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Trend</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[180px] space-y-1">
                  <Label>Parameter</Label>
                  <Select value={paramType} onValueChange={(v) => setParamType(v as ProcessParameterType)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PARAM_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {PROCESS_PARAMETER_TYPE_LABELS[t]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>From</Label>
                  <Input type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>To</Label>
                  <Input type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} />
                </div>
                <div className="min-w-[140px] space-y-1">
                  <Label>Window</Label>
                  <Select value={windowSize} onValueChange={(v) => setWindowSize(v as AveragingWindow)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TREND_WINDOWS.map((w) => (
                        <SelectItem key={w} value={w}>
                          {AVERAGING_WINDOW_LABELS[w]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {!trendReady ? (
                <EmptyState
                  title="Pick a range"
                  description="Choose a parameter and a From/To range to plot its history."
                />
              ) : trend.isLoading ? (
                <Skeleton className="h-96 w-full" />
              ) : chartPoints.length === 0 ? (
                <EmptyState
                  title="No data in range"
                  description="No valid readings for this parameter in the selected window."
                />
              ) : (
                <MeasurementsChart points={chartPoints} isLoading={false} unitSymbol={trendUnitSymbol} />
              )}
            </CardContent>
          </Card>
        </>
      )}
    </>
  )
}
