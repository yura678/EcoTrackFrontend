import { lazy, Suspense, useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { subDays } from 'date-fns'
import { toast } from 'sonner'
import { PageHeader } from '@/shared/layout/PageHeader'
import { objectToSearchParams } from '@/shared/lib/search-params'
import { DataTablePagination } from '@/shared/tables/DataTablePagination'
import { EmptyState } from '@/shared/feedback/EmptyState'
import { Button } from '@/shared/ui/button'
import { Id } from '@domain/shared/id'
import type { AveragingWindow, Measurement, MeasurementQuality } from '@domain/measurement'
import type {
  MeasurementSort,
  MeasurementSummaryFilters,
  MeasurementsPageFilters,
  SortDirection,
} from '@application/measurement/ports/MeasurementRepository'
import { useMeasurementsQuery } from '../hooks/useMeasurementsQuery'
import { useMeasurementsSummaryQuery } from '../hooks/useMeasurementsSummaryQuery'
import { useTimeSeriesQuery } from '../hooks/useTimeSeriesQuery'
import {
  MeasurementsFilters,
  type MeasurementsFilterValues,
} from '../components/MeasurementsFilters'
import { MeasurementsSummary } from '../components/MeasurementsSummary'
import { MeasurementsTable } from '../components/MeasurementsTable'
import { MeasurementDetailSheet } from '../components/MeasurementDetailSheet'

// Lazy-load recharts only when the user actually opens chart mode.
const MeasurementsChart = lazy(() => import('../components/MeasurementsChart'))

const PAGE_SIZE = 20

const ALL_WINDOWS: readonly AveragingWindow[] = [
  'Minute1',
  'Minute10',
  'HalfHour',
  'Hour1',
  'Hour24',
  'Month1',
  'Year1',
]
const ALL_QUALITIES: readonly MeasurementQuality[] = [
  'Valid',
  'Calibration',
  'Maintenance',
  'Invalid',
  'Substituted',
  'Missing',
]
const SORT_FIELDS: readonly MeasurementSort[] = [
  'WindowEnd',
  'Value',
  'DataAvailability',
  'Quality',
]
const DIRECTIONS: readonly SortDirection[] = ['Asc', 'Desc']

const isWindow = (v: string): v is AveragingWindow =>
  (ALL_WINDOWS as readonly string[]).includes(v)
const isQuality = (v: string): v is MeasurementQuality =>
  (ALL_QUALITIES as readonly string[]).includes(v)
const isSort = (v: string): v is MeasurementSort =>
  (SORT_FIELDS as readonly string[]).includes(v)
const isDirection = (v: string): v is SortDirection =>
  (DIRECTIONS as readonly string[]).includes(v)

const defaultDates = (): { fromDate: string; toDate: string } => {
  const now = new Date()
  const yesterday = subDays(now, 1)
  const iso = (d: Date) => d.toISOString().slice(0, 10)
  return { fromDate: iso(yesterday), toDate: iso(now) }
}

interface ParsedState extends MeasurementsFilterValues {
  readonly sort: MeasurementSort
  readonly direction: SortDirection
  readonly page: number
}

const parseState = (sp: URLSearchParams): ParsedState => {
  const defaults = defaultDates()
  const windowRaw = sp.get('window') ?? ''
  const qualityRaw = sp.get('quality') ?? ''
  const sortRaw = sp.get('sort') ?? ''
  const dirRaw = sp.get('dir') ?? ''
  const modeRaw = sp.get('mode') ?? ''
  return {
    siteId: sp.get('siteId') ?? '',
    installationId: sp.get('installationId') ?? '',
    emissionSourceId: sp.get('emissionSourceId') ?? '',
    pollutantId: sp.get('pollutantId') ?? '',
    window: isWindow(windowRaw) ? windowRaw : '',
    quality: isQuality(qualityRaw) ? qualityRaw : '',
    fromDate: sp.get('fromDate') ?? defaults.fromDate,
    toDate: sp.get('toDate') ?? defaults.toDate,
    mode: modeRaw === 'chart' ? 'chart' : 'table',
    sort: isSort(sortRaw) ? sortRaw : 'WindowEnd',
    direction: isDirection(dirRaw) ? dirRaw : 'Desc',
    page: Number(sp.get('page') ?? '1'),
  }
}

const downloadCsv = (rows: readonly Measurement[]) => {
  if (rows.length === 0) {
    toast.error('Nothing to export')
    return
  }
  const header = [
    'id',
    'windowStart',
    'windowEnd',
    'window',
    'aggregation',
    'emissionSourceCode',
    'pollutantCode',
    'value',
    'unitSymbol',
    'normalizedValue',
    'dataAvailability',
    'isRepresentative',
    'quality',
    'qualityNote',
  ]
  const escape = (v: unknown) => {
    if (v === null || v === undefined) return ''
    const s = v instanceof Date ? v.toISOString() : String(v)
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s
  }
  const body = rows
    .map((m) =>
      [
        m.id,
        m.windowStart,
        m.windowEnd,
        m.window,
        m.aggregation,
        m.emissionSourceCode,
        m.pollutantCode,
        m.value,
        m.unitSymbol,
        m.normalizedValue,
        m.dataAvailability,
        m.isRepresentative,
        m.quality,
        m.qualityNote,
      ]
        .map(escape)
        .join(','),
    )
    .join('\n')
  const blob = new Blob([`${header.join(',')}\n${body}`], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `measurements-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function MeasurementsListPage() {
  const [params, setParams] = useSearchParams()
  const state = useMemo(() => parseState(params), [params])
  const [selectedRow, setSelectedRow] = useState<Measurement | null>(null)

  const update = useCallback(
    (next: Partial<ParsedState>) => {
      // When the filter shape changes meaningfully, reset page to 1. We compare on the
      // primitive filter axes only — not sort/page/mode — so sort changes don't kick the
      // user back to page 1 unintentionally.
      const filterChanged =
        next.siteId !== undefined ||
        next.installationId !== undefined ||
        next.emissionSourceId !== undefined ||
        next.pollutantId !== undefined ||
        next.window !== undefined ||
        next.quality !== undefined ||
        next.fromDate !== undefined ||
        next.toDate !== undefined
      const merged: ParsedState = filterChanged
        ? { ...state, ...next, page: 1 }
        : { ...state, ...next }
      setParams(objectToSearchParams(merged), { replace: true })
    },
    [state, setParams],
  )

  const baseFilters: MeasurementsPageFilters | null = useMemo(() => {
    if (!state.installationId) return null
    return {
      installationId: Id<'Installation'>(state.installationId),
      emissionSourceId: state.emissionSourceId
        ? Id<'EmissionSource'>(state.emissionSourceId)
        : undefined,
      pollutantId: state.pollutantId
        ? Id<'Pollutant'>(state.pollutantId)
        : undefined,
      window: state.window || undefined,
      quality: state.quality || undefined,
      from: state.fromDate ? new Date(state.fromDate) : undefined,
      to: state.toDate ? new Date(`${state.toDate}T23:59:59.999Z`) : undefined,
      sort: state.sort,
      direction: state.direction,
      page: state.page,
      pageSize: PAGE_SIZE,
    }
  }, [state])

  const summaryFilters: MeasurementSummaryFilters | null = useMemo(() => {
    if (!baseFilters) return null
    const { sort: _s, direction: _d, page: _p, pageSize: _ps, ...rest } = baseFilters
    void _s
    void _d
    void _p
    void _ps
    return rest
  }, [baseFilters])

  const list = useMeasurementsQuery(baseFilters)
  const summary = useMeasurementsSummaryQuery(summaryFilters)

  // Chart series needs source + pollutant + window — fall back to Hour1 when unset.
  const chartFilters = useMemo(() => {
    if (
      state.mode !== 'chart'
      || !state.emissionSourceId
      || !state.pollutantId
      || !baseFilters?.from
      || !baseFilters?.to
    ) return null
    return {
      pollutantId: Id<'Pollutant'>(state.pollutantId),
      emissionSourceId: Id<'EmissionSource'>(state.emissionSourceId),
      from: baseFilters.from,
      to: baseFilters.to,
      window: state.window || 'Hour1',
      aggregation: 'Average' as const,
    }
  }, [state.mode, state.emissionSourceId, state.pollutantId, state.window, baseFilters])

  const timeSeries = useTimeSeriesQuery(chartFilters)

  const canSwitchToChart = Boolean(state.emissionSourceId && state.pollutantId)
  const hideSourcePollutant = Boolean(state.emissionSourceId && state.pollutantId)
  const hasNarrowFilters = Boolean(
    state.emissionSourceId || state.pollutantId || state.window || state.quality,
  )

  const handleClearNarrow = useCallback(() => {
    update({
      emissionSourceId: '',
      pollutantId: '',
      window: '',
      quality: '',
    })
  }, [update])

  const handleSortChange = useCallback(
    (sort: MeasurementSort, direction: SortDirection) => {
      update({ sort, direction })
    },
    [update],
  )

  const handleReject = useCallback((m: Measurement) => {
    // Reject dialog lives inside the detail sheet — opening it gets the user there.
    setSelectedRow(m)
  }, [])

  const handleExport = useCallback(() => {
    if (list.data?.items) downloadCsv(list.data.items)
  }, [list.data])

  const emptyTitleAndDescription = (): { title: string; description: string } => {
    if (!hasNarrowFilters) {
      return {
        title: 'No measurements in this range',
        description: 'No measurements were recorded for this installation in the selected date range.',
      }
    }
    return {
      title: 'No measurements match',
      description: 'No rows match these filters. Try widening the range or clearing filters.',
    }
  }

  const noInstallation = !state.installationId
  const totalCount = list.data?.totalCount ?? 0

  return (
    <>
      <PageHeader
        title="Measurements"
        description="Aggregated emission measurements"
      />

      <MeasurementsFilters
        value={state}
        onChange={(next) => {
          // Cascade reset is handled inside the picker for site/installation, but we still
          // need to reset emissionSource when installation clears — already handled by
          // MeasurementsFilters via explicit sets.
          update(next)
        }}
        onClearNarrowFilters={handleClearNarrow}
        onExport={handleExport}
        exportDisabled={totalCount === 0 || list.isLoading}
        canSwitchToChart={canSwitchToChart}
      />

      {noInstallation ? (
        <EmptyState
          title="Choose an installation"
          description="Pick a site and installation to load measurements."
        />
      ) : state.mode === 'chart' && canSwitchToChart ? (
        <>
          <MeasurementsSummary
            summary={summary.data}
            isLoading={summary.isLoading}
          />
          <Suspense fallback={<div className="h-96 animate-pulse rounded-md bg-muted/30" />}>
            <MeasurementsChart
              points={timeSeries.data}
              isLoading={timeSeries.isLoading}
              unitSymbol={summary.data?.unitSymbol ?? null}
            />
          </Suspense>
        </>
      ) : (
        <>
          <MeasurementsSummary
            summary={summary.data}
            isLoading={summary.isLoading}
          />

          {totalCount === 0 && !list.isLoading ? (
            <div className="space-y-2">
              <EmptyState {...emptyTitleAndDescription()} />
              {hasNarrowFilters ? (
                <div className="text-center">
                  <Button variant="outline" size="sm" onClick={handleClearNarrow}>
                    Clear filters
                  </Button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <MeasurementsTable
                rows={list.data?.items}
                isLoading={list.isLoading}
                sort={state.sort}
                direction={state.direction}
                hideSourcePollutant={hideSourcePollutant}
                onSortChange={handleSortChange}
                onRowClick={(m) => setSelectedRow(m)}
                onReject={handleReject}
              />
              {list.data ? (
                <DataTablePagination
                  page={list.data.page}
                  pageSize={list.data.pageSize}
                  totalCount={list.data.totalCount}
                  onPageChange={(p) => update({ page: p })}
                />
              ) : null}
            </>
          )}
        </>
      )}

      <MeasurementDetailSheet
        measurement={selectedRow}
        onOpenChange={(open) => {
          if (!open) setSelectedRow(null)
        }}
      />
    </>
  )
}
