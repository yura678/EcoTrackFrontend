import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { ExternalLink, RotateCcw, Search, XCircle } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type {
  ComplianceEvent,
  ComplianceEventDetail,
  ComplianceEventDeviceRef,
  ComplianceEventLimitRef,
  ComplianceEventMeasurementRef,
  ComplianceEventPollutantRef,
  ComplianceEventResolutionRef,
  ComplianceEventSourceRef,
  ComplianceEventStatus,
} from '@domain/compliance'
import {
  AVERAGING_WINDOW_LABELS,
  COMPLIANCE_EVENT_TYPE_LABELS,
  DEVICE_STATUS_LABELS,
  EMISSION_SOURCE_KIND_LABELS,
  LIMIT_TYPE_LABELS,
  MEASUREMENT_QUALITY_LABELS,
  MONITORING_DEVICE_TYPE_LABELS,
  RESOLUTION_REASON_LABELS,
} from '@domain/compliance'
import type { Id } from '@domain/shared/id'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/shared/ui/sheet'
import { useInvestigateComplianceEvent } from '../hooks/useInvestigateComplianceEvent'
import { useReopenComplianceEvent } from '../hooks/useReopenComplianceEvent'

interface Props {
  readonly eventId: Id<'ComplianceEvent'> | null
  readonly onOpenChange: (open: boolean) => void
  // Page-level CloseEventDialog needs the lean ComplianceEvent shape to drive its form.
  readonly onRequestClose: (event: ComplianceEvent) => void
}

const statusVariant = (s: ComplianceEventStatus) =>
  s === 'Open' ? 'destructive' : s === 'Investigating' ? 'secondary' : 'default'

const formatDateTime = (d: Date) => format(d, 'yyyy-MM-dd HH:mm')

// Convert ComplianceEventDetail back to ComplianceEvent for the CloseEventDialog. The dialog
// only needs id/eventType/detectedAt and we have those; null out the rest of the lean fields.
const toLeanEvent = (d: ComplianceEventDetail): ComplianceEvent => ({
  id: d.id,
  eventType: d.eventType,
  emissionSourceId: d.emissionSource.id,
  emissionSourceCode: d.emissionSource.code,
  measurementId: d.measurement?.id ?? null,
  limitId: d.limit?.id ?? null,
  deviceId: d.device?.id ?? null,
  deviceSerialNumber: d.device?.serialNumber ?? null,
  windowStart: d.windowStart,
  windowEnd: d.windowEnd,
  ratio: d.ratio,
  status: d.status,
  detectedAt: d.detectedAt,
  closedAt: d.closedAt,
  updatedAt: d.updatedAt,
  notes: d.notes,
  isCurrentlyViolating: d.isCurrentlyViolating,
  resolutionReason: d.resolution?.reason ?? null,
  resolutionNote: d.resolution?.note ?? null,
  resolvedByUserId: d.resolution?.resolvedByUserId ?? null,
})

export const ComplianceEventDetailsSheet = ({
  eventId,
  onOpenChange,
  onRequestClose,
}: Props) => {
  const open = eventId !== null
  const getEventById = useUseCase((c) => c.complianceRepository.getEventById)
  const query = useQuery({
    queryKey: ['compliance', 'event', eventId],
    queryFn: async () => R.getOrThrow(await getEventById(eventId!)),
    enabled: open,
  })

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-xl w-full overflow-y-auto">
        {query.isLoading || !query.data ? (
          <DetailsSkeleton />
        ) : query.isError ? (
          <DetailsError message={query.error instanceof Error ? query.error.message : 'Failed to load event'} />
        ) : (
          <DetailsBody
            detail={query.data}
            onRequestClose={() => onRequestClose(toLeanEvent(query.data))}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

const DetailsSkeleton = () => (
  <div className="space-y-4">
    <Skeleton className="h-6 w-2/3" />
    <Skeleton className="h-4 w-1/2" />
    <Skeleton className="h-24 w-full" />
    <Skeleton className="h-32 w-full" />
  </div>
)

const DetailsError = ({ message }: { readonly message: string }) => (
  <div className="space-y-2">
    <SheetTitle>Failed to load event</SheetTitle>
    <SheetDescription>{message}</SheetDescription>
  </div>
)

interface BodyProps {
  readonly detail: ComplianceEventDetail
  readonly onRequestClose: () => void
}

const DetailsBody = ({ detail, onRequestClose }: BodyProps) => {
  const investigate = useInvestigateComplianceEvent()
  const reopen = useReopenComplianceEvent()

  const title = COMPLIANCE_EVENT_TYPE_LABELS[detail.eventType]

  return (
    <div className="space-y-5">
      <SheetHeader className="space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <SheetTitle className="text-xl">{title}</SheetTitle>
          <Badge variant={statusVariant(detail.status)}>{detail.status}</Badge>
          {detail.isCurrentlyViolating === true ? (
            <Badge variant="destructive">Currently violating</Badge>
          ) : null}
        </div>
        <SheetDescription>
          Detected {formatDateTime(detail.detectedAt)} · Window{' '}
          {formatDateTime(detail.windowStart)} → {formatDateTime(detail.windowEnd)}
        </SheetDescription>
      </SheetHeader>

      {detail.notes ? (
        <Section title="Summary">
          <p className="text-sm">{detail.notes}</p>
          {/* The note is a snapshot frozen at detection time. The materializer may have
              re-computed the underlying measurement afterwards (e.g. late raw samples
              landed) and the live state in the Measurement section can disagree.
              Surface that explicitly so the operator does not think one side is wrong. */}
          {detail.eventType === 'DataAvailabilityLoss'
          && detail.measurement
          && detail.isCurrentlyViolating === false ? (
            <p className="text-xs text-muted-foreground mt-2">
              Snapshot at detection. Current measurement now reports{' '}
              {detail.measurement.validPointsCount}/{detail.measurement.expectedPointsCount}
              {' '}valid (
              {detail.measurement.expectedPointsCount > 0
                ? Math.round(
                    (detail.measurement.validPointsCount /
                      detail.measurement.expectedPointsCount) *
                      100,
                  )
                : 0}
              %) — late raw samples likely arrived after detection and re-materialized the
              window. The event stays open until an operator closes it.
            </p>
          ) : null}
          {detail.eventType === 'DataAvailabilityLoss'
          && detail.measurement
          && detail.isCurrentlyViolating === true
          && detail.measurement.expectedPointsCount > 0
          && detail.measurement.validPointsCount / detail.measurement.expectedPointsCount >= 0.75 ? (
            <p className="text-xs text-amber-600 mt-2">
              This specific window has since recovered to{' '}
              {detail.measurement.validPointsCount}/{detail.measurement.expectedPointsCount}
              {' '}valid, but the source still has a data-availability problem in a
              <span className="font-medium"> later </span>
              window — the &ldquo;Currently violating&rdquo; badge reflects the latest
              probe across all windows for this source &amp; pollutant, not just the one
              shown below.
            </p>
          ) : null}
          {detail.eventType === 'LimitExceedance'
          && detail.measurement
          && detail.limit ? (
            <p className="text-xs text-muted-foreground mt-2">
              Snapshot at detection. Current measurement reports{' '}
              {(detail.measurement.normalizedValue ?? detail.measurement.value).toFixed(3)}
              {' '}
              {detail.measurement.unit}
              {detail.measurement.normalizedValue !== null ? ' (normalized)' : ''} vs{' '}
              {detail.limit.value} {detail.limit.unit} limit —{' '}
              {detail.isCurrentlyViolating === true
                ? 'still over threshold.'
                : detail.isCurrentlyViolating === false
                  ? 'now back under threshold.'
                  : 'live status could not be re-probed.'}
            </p>
          ) : null}
        </Section>
      ) : null}

      {detail.ratio !== null ? <RatioBlock ratio={detail.ratio} /> : null}

      <SourceSection source={detail.emissionSource} />

      {detail.measurement ? <MeasurementSection m={detail.measurement} /> : null}
      {detail.limit ? <LimitSection l={detail.limit} /> : null}
      {detail.device ? <DeviceSection d={detail.device} /> : null}
      {detail.resolution ? <ResolutionSection r={detail.resolution} /> : null}

      <div className="flex gap-2 justify-end pt-2 border-t">
        {detail.status === 'Closed' ? (
          <Button
            variant="outline"
            onClick={() => reopen.mutate(detail.id)}
            disabled={reopen.isPending}
          >
            <RotateCcw className="size-4 mr-2" />
            Reopen
          </Button>
        ) : (
          <>
            {detail.status === 'Open' ? (
              <Button
                variant="outline"
                onClick={() => investigate.mutate(detail.id)}
                disabled={investigate.isPending}
              >
                <Search className="size-4 mr-2" />
                Investigate
              </Button>
            ) : null}
            <Button variant="destructive" onClick={onRequestClose}>
              <XCircle className="size-4 mr-2" />
              Close event
            </Button>
          </>
        )}
      </div>
    </div>
  )
}

interface SectionProps {
  readonly title: string
  readonly action?: React.ReactNode
  readonly children: React.ReactNode
}

const Section = ({ title, action, children }: SectionProps) => (
  <section className="rounded-md border bg-card p-4 space-y-2">
    <div className="flex items-center justify-between">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {action}
    </div>
    {children}
  </section>
)

interface RowProps {
  readonly label: string
  readonly value: React.ReactNode
}

const Row = ({ label, value }: RowProps) => (
  <div className="flex justify-between gap-3 text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className="text-foreground text-right">{value}</span>
  </div>
)

const RatioBlock = ({ ratio }: { readonly ratio: number }) => {
  const percent = Math.round(ratio * 100)
  const color =
    ratio >= 1 ? 'text-destructive' : ratio >= 0.8 ? 'text-amber-600' : 'text-foreground'
  return (
    <Section title="Ratio">
      <div className={`text-3xl font-semibold ${color}`}>{percent}%</div>
      <p className="text-xs text-muted-foreground">Observed value relative to limit</p>
    </Section>
  )
}

const SourceSection = ({ source }: { readonly source: ComplianceEventSourceRef }) => {
  const navigate = useNavigate()
  return (
    <Section
      title="Emission source"
      action={
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(`/emission-sources/${source.id}`)}
        >
          <ExternalLink className="size-3 mr-1" />
          Open
        </Button>
      }
    >
      <Row label="Code" value={source.code} />
      <Row label="Kind" value={EMISSION_SOURCE_KIND_LABELS[source.kind]} />
      <Row
        label="Installation"
        value={
          <Button
            variant="link"
            className="h-auto p-0 text-foreground"
            onClick={() => navigate(`/installations/${source.installationId}`)}
          >
            {source.installationName || '—'}
          </Button>
        }
      />
      <Row
        label="Site"
        value={
          <Button
            variant="link"
            className="h-auto p-0 text-foreground"
            onClick={() => navigate(`/sites/${source.siteId}`)}
          >
            {source.siteName || '—'}
          </Button>
        }
      />
    </Section>
  )
}

const PollutantRow = ({ pollutant }: { readonly pollutant: ComplianceEventPollutantRef }) => (
  <Row
    label="Pollutant"
    value={
      <span>
        {pollutant.name}{' '}
        <span className="text-muted-foreground">({pollutant.code})</span>
      </span>
    }
  />
)

const MeasurementSection = ({ m }: { readonly m: ComplianceEventMeasurementRef }) => {
  const availability = m.expectedPointsCount > 0
    ? `${m.validPointsCount}/${m.expectedPointsCount} (${Math.round((m.validPointsCount / m.expectedPointsCount) * 100)}%)`
    : `${m.validPointsCount}/${m.expectedPointsCount}`
  return (
    <Section title="Measurement">
      <Row label="Value" value={`${m.value} ${m.unit}`} />
      {m.normalizedValue !== null ? (
        <Row label="Normalized" value={`${m.normalizedValue} ${m.unit}`} />
      ) : null}
      <PollutantRow pollutant={m.pollutant} />
      <Row label="Window" value={AVERAGING_WINDOW_LABELS[m.window]} />
      <Row label="Aggregation" value={m.aggregation} />
      <Row label="Quality" value={MEASUREMENT_QUALITY_LABELS[m.quality]} />
      <Row label="Data availability" value={availability} />
      <Row
        label="Period"
        value={`${formatDateTime(m.windowStart)} → ${formatDateTime(m.windowEnd)}`}
      />
    </Section>
  )
}

const LimitSection = ({ l }: { readonly l: ComplianceEventLimitRef }) => (
  <Section title="Limit">
    <Row label="Value" value={`${l.value} ${l.unit}`} />
    <Row label="Type" value={LIMIT_TYPE_LABELS[l.limitType]} />
    <Row label="Period" value={AVERAGING_WINDOW_LABELS[l.period]} />
    <PollutantRow pollutant={l.pollutant} />
    <Row
      label="Valid from"
      value={l.validTo ? `${formatDateTime(l.validFrom)} → ${formatDateTime(l.validTo)}` : formatDateTime(l.validFrom)}
    />
  </Section>
)

const DeviceSection = ({ d }: { readonly d: ComplianceEventDeviceRef }) => {
  const navigate = useNavigate()
  return (
    <Section
      title="Device"
      action={
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(`/devices/${d.id}`)}
        >
          <ExternalLink className="size-3 mr-1" />
          Open
        </Button>
      }
    >
      <Row label="Model" value={d.model} />
      <Row label="Serial number" value={d.serialNumber} />
      <Row label="Type" value={MONITORING_DEVICE_TYPE_LABELS[d.type]} />
      <Row label="Status" value={DEVICE_STATUS_LABELS[d.status]} />
    </Section>
  )
}

const ResolutionSection = ({ r }: { readonly r: ComplianceEventResolutionRef }) => (
  <Section title="Resolution">
    <Row label="Reason" value={RESOLUTION_REASON_LABELS[r.reason]} />
    {r.note ? <Row label="Note" value={r.note} /> : null}
    {r.resolvedByDisplayName ? (
      <Row label="Closed by" value={r.resolvedByDisplayName} />
    ) : null}
    {r.closedAt ? <Row label="Closed at" value={formatDateTime(r.closedAt)} /> : null}
  </Section>
)
