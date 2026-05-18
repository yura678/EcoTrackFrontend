import { useState } from 'react'
import { format } from 'date-fns'
import { Link } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import type { Measurement } from '@domain/measurement'
import {
  AVERAGING_WINDOW_LABELS,
  MEASUREMENT_QUALITY_LABELS,
} from '@domain/compliance/labels'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Progress } from '@/shared/ui/progress'
import { Textarea } from '@/shared/ui/textarea'
import { Label } from '@/shared/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/shared/ui/sheet'
import { useRejectMeasurement } from '../hooks/useRejectMeasurement'

interface Props {
  readonly measurement: Measurement | null
  readonly onOpenChange: (open: boolean) => void
}

const qualityVariant = (q: Measurement['quality']) =>
  q === 'Valid'
    ? 'default'
    : q === 'Calibration' || q === 'Maintenance' || q === 'Substituted'
      ? 'secondary'
      : q === 'Invalid'
        ? 'destructive'
        : 'outline'

const Section = ({
  title,
  children,
}: {
  readonly title: string
  readonly children: React.ReactNode
}) => (
  <div className="space-y-2">
    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      {title}
    </h3>
    {children}
  </div>
)

const Row = ({
  label,
  children,
}: {
  readonly label: string
  readonly children: React.ReactNode
}) => (
  <div className="flex justify-between gap-3 text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium text-right">{children}</span>
  </div>
)

export const MeasurementDetailSheet = ({ measurement, onOpenChange }: Props) => {
  const [confirmReject, setConfirmReject] = useState(false)
  const [reason, setReason] = useState('')
  const reject = useRejectMeasurement()

  const handleReject = async () => {
    if (!measurement) return
    if (reason.trim().length === 0) return
    await reject.mutateAsync({ id: measurement.id, reason: reason.trim() })
    setConfirmReject(false)
    setReason('')
    onOpenChange(false)
  }

  return (
    <Sheet open={measurement !== null} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        {measurement ? (
          <>
            <SheetHeader>
              <SheetTitle className="font-mono">
                {measurement.emissionSourceCode} · {measurement.pollutantCode}
              </SheetTitle>
              <SheetDescription>
                {format(measurement.windowStart, 'yyyy-MM-dd HH:mm')} →{' '}
                {format(measurement.windowEnd, 'yyyy-MM-dd HH:mm')}
              </SheetDescription>
            </SheetHeader>

            <div className="mt-4 flex flex-wrap gap-2">
              <Badge variant={qualityVariant(measurement.quality)}>
                {MEASUREMENT_QUALITY_LABELS[measurement.quality]}
              </Badge>
              <Badge variant={measurement.isRepresentative ? 'default' : 'destructive'}>
                {measurement.isRepresentative ? 'Representative' : 'Not representative'}
              </Badge>
              <Badge variant="outline">
                {AVERAGING_WINDOW_LABELS[measurement.window]} · {measurement.aggregation}
              </Badge>
            </div>

            <div className="mt-6 space-y-6">
              <Section title="Value">
                <div className="text-3xl font-semibold tabular-nums">
                  {measurement.value.toFixed(3)}{' '}
                  <span className="text-base text-muted-foreground font-normal">
                    {measurement.unitSymbol}
                  </span>
                </div>
                {measurement.normalizedValue !== null ? (
                  <div className="text-sm text-muted-foreground tabular-nums">
                    {measurement.normalizedValue.toFixed(3)} @ O₂ reference
                  </div>
                ) : null}
                {measurement.uncertainty !== null ? (
                  <div className="text-xs text-muted-foreground tabular-nums">
                    ± {measurement.uncertainty.toFixed(3)}
                  </div>
                ) : null}
              </Section>

              <Section title="Data availability">
                <div className="flex items-center gap-3">
                  <Progress
                    value={Math.round(measurement.dataAvailability * 100)}
                    className="h-2 flex-1"
                  />
                  <span className="text-sm font-medium tabular-nums w-12 text-right">
                    {Math.round(measurement.dataAvailability * 100)}%
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {measurement.validPointsCount}/{measurement.expectedPointsCount} valid samples
                </div>
                {!measurement.isRepresentative ? (
                  <div className="text-xs text-destructive">
                    Below IED 75% representativeness threshold — compliance limits do not apply.
                  </div>
                ) : null}
              </Section>

              {measurement.quality === 'Substituted' ? (
                <Section title="Substitution">
                  <Row label="By">{measurement.substitutedBy ?? '—'}</Row>
                  {measurement.substitutionReason ? (
                    <div className="text-sm">{measurement.substitutionReason}</div>
                  ) : null}
                  {measurement.substitutedAt ? (
                    <Row label="At">
                      {format(measurement.substitutedAt, 'yyyy-MM-dd HH:mm')}
                    </Row>
                  ) : null}
                </Section>
              ) : null}

              {measurement.qualityNote ? (
                <Section title="Quality note">
                  <p className="text-sm">{measurement.qualityNote}</p>
                </Section>
              ) : null}

              <Section title="Lineage">
                <Link
                  to={`/emission-sources/${measurement.emissionSourceId}`}
                  className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                >
                  Source <ExternalLink className="size-3" />
                </Link>
                {measurement.deviceId ? (
                  <div className="text-xs text-muted-foreground font-mono">
                    Device: {measurement.deviceId}
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground italic">
                    No device — aggregate from continuous monitoring rollup.
                  </div>
                )}
              </Section>

              <Section title="Identifiers">
                <Row label="ID">
                  <span className="font-mono text-xs">{measurement.id}</span>
                </Row>
                <Row label="Created">
                  {format(measurement.createdAt, 'yyyy-MM-dd HH:mm')}
                </Row>
                {measurement.updatedAt ? (
                  <Row label="Updated">
                    {format(measurement.updatedAt, 'yyyy-MM-dd HH:mm')}
                  </Row>
                ) : null}
              </Section>
            </div>

            <div className="mt-6 flex justify-end">
              {measurement.quality !== 'Invalid' ? (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setConfirmReject(true)}
                >
                  Reject measurement
                </Button>
              ) : null}
            </div>

            <Dialog open={confirmReject} onOpenChange={setConfirmReject}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Reject measurement</DialogTitle>
                  <DialogDescription>
                    Provide a reason. Rejected measurements are marked Invalid and excluded
                    from compliance aggregates.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-2">
                  <Label htmlFor="reject-reason">Reason</Label>
                  <Textarea
                    id="reject-reason"
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. Sensor fault confirmed via field check on 2026-05-29."
                  />
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setConfirmReject(false)}
                    disabled={reject.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleReject}
                    disabled={reject.isPending || reason.trim().length === 0}
                  >
                    Reject
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
