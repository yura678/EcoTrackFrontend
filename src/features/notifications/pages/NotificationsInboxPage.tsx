import { useCallback, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { format } from 'date-fns'
import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { objectToSearchParams } from '@/shared/lib/search-params'
import type {
  ComplianceEvent,
  ComplianceEventStatus,
  ComplianceEventType,
  ResolutionReason,
} from '@domain/compliance'
import { COMPLIANCE_EVENT_TYPE_LABELS } from '@domain/compliance'
import { Id as IdOf } from '@domain/shared/id'
import type { Id } from '@domain/shared/id'
import type { ComplianceEventsFilters as Filters } from '@application/compliance/ports/ComplianceRepository'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { DataTablePagination } from '@/shared/tables/DataTablePagination'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { EventActionsCell } from '@features/compliance/components/EventActionsCell'
import { CloseEventDialog } from '@features/compliance/components/CloseEventDialog'
import { BulkCloseEventsDialog } from '@features/compliance/components/BulkCloseEventsDialog'
import { ComplianceEventDetailsSheet } from '@features/compliance/components/ComplianceEventDetailsSheet'
import {
  ComplianceEventsFilters,
  type ComplianceEventsFilterValues,
} from '../components/ComplianceEventsFilters'

const PAGE_SIZE = 20

const EVENT_TYPES: readonly ComplianceEventType[] = [
  'LimitExceedance',
  'DataAvailabilityLoss',
  'DeviceOffline',
  'CalibrationFailure',
  'MissingMeasurement',
  'OutOfRangeReading',
  'UnenforceableLimit',
]
const RESOLUTION_REASONS: readonly ResolutionReason[] = [
  'SensorFault',
  'DataGap',
  'TrueExceedance',
  'OperatorAction',
  'Other',
]
const STATUSES: readonly ComplianceEventStatus[] = ['Open', 'Investigating', 'Closed']

const isStatus = (v: string): v is ComplianceEventStatus =>
  (STATUSES as readonly string[]).includes(v)
const isEventType = (v: string): v is ComplianceEventType =>
  (EVENT_TYPES as readonly string[]).includes(v)
const isReason = (v: string): v is ResolutionReason =>
  (RESOLUTION_REASONS as readonly string[]).includes(v)

const statusVariant = (s: ComplianceEventStatus) =>
  s === 'Open' ? 'destructive' : s === 'Investigating' ? 'secondary' : 'default'

interface ParsedState extends ComplianceEventsFilterValues {
  readonly page: number
}

const parse = (sp: URLSearchParams): ParsedState => {
  const statusRaw = sp.get('status') ?? 'Open'
  const eventTypeRaw = sp.get('eventType') ?? ''
  const reasonRaw = sp.get('resolutionReason') ?? ''
  return {
    status: statusRaw === 'all' ? 'all' : isStatus(statusRaw) ? statusRaw : 'Open',
    eventType: isEventType(eventTypeRaw) ? eventTypeRaw : '',
    siteId: sp.get('siteId') ?? '',
    installationId: sp.get('installationId') ?? '',
    emissionSourceId: sp.get('emissionSourceId') ?? '',
    resolutionReason: isReason(reasonRaw) ? reasonRaw : '',
    fromDate: sp.get('fromDate') ?? '',
    toDate: sp.get('toDate') ?? '',
    page: Number(sp.get('page') ?? '1'),
  }
}

export default function NotificationsInboxPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const state = useMemo(() => parse(params), [params])
  const [toClose, setToClose] = useState<ComplianceEvent | null>(null)
  const [openId, setOpenId] = useState<Id<'ComplianceEvent'> | null>(null)
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [bulkOpen, setBulkOpen] = useState(false)

  const update = useCallback(
    (next: Partial<ParsedState>) => {
      // Any filter change resets to page 1; an explicit page change leaves filters intact.
      const filterChanged = Object.keys(next).some((k) => k !== 'page')
      const merged: ParsedState = filterChanged
        ? { ...state, ...next, page: 1 }
        : { ...state, ...next }
      setParams(objectToSearchParams(merged), { replace: true })
      setSelected(new Set())
    },
    [state, setParams],
  )

  const filters: Filters = useMemo(
    () => ({
      status: state.status === 'all' ? undefined : state.status,
      eventType: state.eventType || undefined,
      siteId: state.siteId ? IdOf<'Site'>(state.siteId) : undefined,
      installationId: state.installationId
        ? IdOf<'Installation'>(state.installationId)
        : undefined,
      emissionSourceId: state.emissionSourceId
        ? IdOf<'EmissionSource'>(state.emissionSourceId)
        : undefined,
      resolutionReason: state.resolutionReason || undefined,
      from: state.fromDate ? new Date(state.fromDate) : undefined,
      to: state.toDate ? new Date(`${state.toDate}T23:59:59.999Z`) : undefined,
      page: state.page,
      pageSize: PAGE_SIZE,
    }),
    [state],
  )

  const fetch = useUseCase((c) => c.complianceRepository.listEvents)
  const query = useQuery({
    queryKey: ['compliance', 'events', filters],
    queryFn: async () => R.getOrThrow(await fetch(filters)),
    staleTime: 15_000,
    placeholderData: (prev) => prev,
  })

  const handleClear = useCallback(() => {
    setParams(objectToSearchParams({ status: 'Open', page: 1 }), { replace: true })
    setSelected(new Set())
  }, [setParams])

  const isRowSelectable = (e: ComplianceEvent) => e.status === 'Open' || e.status === 'Investigating'
  const closeableIds = (query.data?.items ?? []).filter(isRowSelectable).map((e) => e.id)
  const toggleRow = (key: string, checked: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(key)
      else next.delete(key)
      return next
    })
  const toggleAll = (checked: boolean) => setSelected(checked ? new Set(closeableIds) : new Set())
  const clearSelection = () => setSelected(new Set())

  const columns: readonly ColumnDef<ComplianceEvent>[] = [
    {
      key: 'type',
      header: 'Type',
      cell: (e) => COMPLIANCE_EVENT_TYPE_LABELS[e.eventType],
      width: '220px',
    },
    {
      key: 'status',
      header: 'Status',
      cell: (e) => <Badge variant={statusVariant(e.status)}>{e.status}</Badge>,
      width: '140px',
    },
    {
      key: 'detected',
      header: 'Detected',
      cell: (e) => format(e.detectedAt, 'yyyy-MM-dd HH:mm'),
      width: '160px',
    },
    {
      key: 'window',
      header: 'Window',
      cell: (e) =>
        `${format(e.windowStart, 'MM-dd HH:mm')} → ${format(e.windowEnd, 'MM-dd HH:mm')}`,
      width: '220px',
    },
    {
      key: 'ratio',
      header: 'Ratio',
      cell: (e) => (e.ratio !== null ? `${(e.ratio * 100).toFixed(0)}%` : '—'),
      width: '90px',
    },
    {
      key: 'source',
      header: 'Source',
      cell: (e) => e.emissionSourceCode ?? '—',
      width: '140px',
    },
    {
      key: 'actions',
      header: '',
      // Stop click bubbling so action-button clicks don't also open the details sheet.
      cell: (e) => (
        <div onClick={(ev) => ev.stopPropagation()}>
          <EventActionsCell event={e} onRequestClose={setToClose} />
        </div>
      ),
      width: '110px',
    },
  ]

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Real-time compliance events for your enterprise"
        actions={
          <Button variant="outline" onClick={() => navigate('/notifications/subscriptions')}>
            Manage subscriptions
          </Button>
        }
      />
      <ComplianceEventsFilters value={state} onChange={update} onClear={handleClear} />
      {selected.size > 0 ? (
        <div className="mb-3 flex items-center gap-3 rounded-md border bg-muted/30 px-3 py-2 text-sm">
          <span className="font-medium">{selected.size} selected</span>
          <Button size="sm" variant="destructive" onClick={() => setBulkOpen(true)}>
            Close selected
          </Button>
          <Button size="sm" variant="ghost" onClick={clearSelection}>
            Clear
          </Button>
        </div>
      ) : null}
      <DataTable
        columns={columns}
        rows={query.data?.items}
        isLoading={query.isLoading}
        rowKey={(e) => e.id}
        onRowClick={(e) => setOpenId(e.id)}
        selectedKeys={selected}
        onToggleRow={toggleRow}
        onToggleAll={toggleAll}
        isRowSelectable={isRowSelectable}
        emptyTitle="No notifications"
        emptyDescription="No compliance events match the current filters."
      />
      {query.data ? (
        <DataTablePagination
          page={query.data.page}
          pageSize={query.data.pageSize}
          totalCount={query.data.totalCount}
          onPageChange={(p) => update({ page: p })}
        />
      ) : null}

      <CloseEventDialog
        open={toClose !== null}
        onOpenChange={(o) => !o && setToClose(null)}
        event={toClose}
      />

      <BulkCloseEventsDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        ids={[...selected].map((id) => IdOf<'ComplianceEvent'>(id))}
        onClosed={clearSelection}
      />

      <ComplianceEventDetailsSheet
        eventId={openId}
        onOpenChange={(o) => !o && setOpenId(null)}
        onRequestClose={(ev) => {
          setOpenId(null)
          setToClose(ev)
        }}
      />
    </>
  )
}
