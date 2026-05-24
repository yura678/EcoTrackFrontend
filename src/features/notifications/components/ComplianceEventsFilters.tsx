import { X } from 'lucide-react'
import { useScopeCascade } from '@features/emission-sources/hooks/useScopeCascade'
import type {
  ComplianceEventStatus,
  ComplianceEventType,
  ResolutionReason,
} from '@domain/compliance'
import {
  COMPLIANCE_EVENT_TYPE_LABELS,
  RESOLUTION_REASON_LABELS,
} from '@domain/compliance'
import { Label } from '@/shared/ui/label'
import { Input } from '@/shared/ui/input'
import { Button } from '@/shared/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select'

export interface ComplianceEventsFilterValues {
  readonly status: ComplianceEventStatus | 'all'
  readonly eventType: ComplianceEventType | ''
  readonly siteId: string
  readonly installationId: string
  readonly emissionSourceId: string
  readonly resolutionReason: ResolutionReason | ''
  readonly fromDate: string
  readonly toDate: string
}

interface Props {
  readonly value: ComplianceEventsFilterValues
  readonly onChange: (next: Partial<ComplianceEventsFilterValues>) => void
  readonly onClear: () => void
}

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

const ANY_VALUE = '__any__'

export const ComplianceEventsFilters = ({ value, onChange, onClear }: Props) => {
  const { enterpriseId, sites, installations, sources } = useScopeCascade(
    value.siteId,
    value.installationId,
  )

  // Resolution reason only carries meaning for closed events — the reason is recorded at
  // close time. Hide the control otherwise so a null-match filter can't strand the user.
  const showResolutionReason = value.status === 'Closed'

  return (
    <div className="space-y-3 mb-4">
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
        <div className="space-y-1">
          <Label>Status</Label>
          <Select
            value={value.status}
            onValueChange={(v) =>
              onChange({
                status: v as ComplianceEventsFilterValues['status'],
                // Drop the resolution-reason filter when leaving Closed — it would be a
                // no-op against Open/Investigating rows and confuse the result count.
                ...(v !== 'Closed' ? { resolutionReason: '' } : {}),
              })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="Open">Open</SelectItem>
              <SelectItem value="Investigating">Investigating</SelectItem>
              <SelectItem value="Closed">Closed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Event type</Label>
          <Select
            value={value.eventType || ANY_VALUE}
            onValueChange={(v) =>
              onChange({ eventType: v === ANY_VALUE ? '' : (v as ComplianceEventType) })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Any type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY_VALUE}>Any type</SelectItem>
              {EVENT_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {COMPLIANCE_EVENT_TYPE_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Site</Label>
          <Select
            value={value.siteId || ANY_VALUE}
            onValueChange={(v) =>
              onChange({
                siteId: v === ANY_VALUE ? '' : v,
                installationId: '',
                emissionSourceId: '',
              })
            }
            disabled={enterpriseId === null || sites.isLoading}
          >
            <SelectTrigger>
              <SelectValue placeholder={sites.isLoading ? 'Loading…' : 'Any site'} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY_VALUE}>Any site</SelectItem>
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
          <Select
            value={value.installationId || ANY_VALUE}
            onValueChange={(v) =>
              onChange({
                installationId: v === ANY_VALUE ? '' : v,
                emissionSourceId: '',
              })
            }
            disabled={value.siteId === '' || installations.isLoading}
          >
            <SelectTrigger>
              <SelectValue
                placeholder={
                  value.siteId === ''
                    ? 'Choose site first'
                    : installations.isLoading
                      ? 'Loading…'
                      : 'Any installation'
                }
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY_VALUE}>Any installation</SelectItem>
              {(installations.data ?? []).map((i) => (
                <SelectItem key={i.id} value={i.id}>
                  {i.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1 min-w-[180px]">
          <Label>Emission source</Label>
          <Select
            value={value.emissionSourceId || ANY_VALUE}
            onValueChange={(v) =>
              onChange({ emissionSourceId: v === ANY_VALUE ? '' : v })
            }
            disabled={value.installationId === '' || sources.isLoading}
          >
            <SelectTrigger>
              <SelectValue
                placeholder={
                  value.installationId === ''
                    ? 'Choose installation first'
                    : sources.isLoading
                      ? 'Loading…'
                      : 'Any source'
                }
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY_VALUE}>Any source</SelectItem>
              {(sources.data?.items ?? []).map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {showResolutionReason ? (
          <div className="space-y-1 min-w-[180px]">
            <Label>Resolution reason</Label>
            <Select
              value={value.resolutionReason || ANY_VALUE}
              onValueChange={(v) =>
                onChange({ resolutionReason: v === ANY_VALUE ? '' : (v as ResolutionReason) })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Any reason" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY_VALUE}>Any reason</SelectItem>
                {RESOLUTION_REASONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {RESOLUTION_REASON_LABELS[r]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        <div className="space-y-1">
          <Label>From</Label>
          <Input
            type="date"
            value={value.fromDate}
            onChange={(e) => onChange({ fromDate: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label>To</Label>
          <Input
            type="date"
            value={value.toDate}
            onChange={(e) => onChange({ toDate: e.target.value })}
          />
        </div>

        <Button type="button" variant="outline" size="sm" onClick={onClear}>
          <X className="size-4 mr-1" /> Clear
        </Button>
      </div>
    </div>
  )
}
