import { Download, BarChart3, TableIcon, X } from 'lucide-react'
import { useScopeCascade } from '@features/emission-sources/hooks/useScopeCascade'
import type { AveragingWindow, MeasurementQuality } from '@domain/measurement'
import {
  AVERAGING_WINDOW_LABELS,
  MEASUREMENT_QUALITY_LABELS,
} from '@domain/compliance/labels'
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
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group'
import { usePollutantsQuery } from '@features/pollutants/hooks/usePollutantsQuery'

export type ViewMode = 'table' | 'chart'

export interface MeasurementsFilterValues {
  readonly siteId: string
  readonly installationId: string
  readonly emissionSourceId: string
  readonly pollutantId: string
  readonly window: AveragingWindow | ''
  readonly quality: MeasurementQuality | ''
  readonly fromDate: string
  readonly toDate: string
  readonly mode: ViewMode
}

interface Props {
  readonly value: MeasurementsFilterValues
  readonly onChange: (next: Partial<MeasurementsFilterValues>) => void
  readonly onClearNarrowFilters: () => void
  readonly onExport: () => void
  readonly exportDisabled?: boolean
  readonly canSwitchToChart: boolean
}

const WINDOWS: readonly AveragingWindow[] = [
  'Minute1',
  'Minute10',
  'HalfHour',
  'Hour1',
  'Hour24',
  'Month1',
  'Year1',
]

const QUALITIES: readonly MeasurementQuality[] = [
  'Valid',
  'Calibration',
  'Maintenance',
  'Invalid',
  'Substituted',
  'Missing',
]

const ANY_VALUE = '__any__'

export const MeasurementsFilters = ({
  value,
  onChange,
  onClearNarrowFilters,
  onExport,
  exportDisabled,
  canSwitchToChart,
}: Props) => {
  const { data: pollutants = [] } = usePollutantsQuery()
  const { enterpriseId, sites, installations, sources } = useScopeCascade(
    value.siteId,
    value.installationId,
  )

  return (
    <div className="space-y-3 mb-4">
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
        <div className="space-y-1">
          <Label>Site</Label>
          <Select
            value={value.siteId}
            onValueChange={(v) =>
              onChange({
                siteId: v,
                installationId: '',
                emissionSourceId: '',
              })
            }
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
        <div className="space-y-1">
          <Label>Installation</Label>
          <Select
            value={value.installationId}
            onValueChange={(v) =>
              onChange({ installationId: v, emissionSourceId: '' })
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
        <div className="space-y-1">
          <Label>Emission source</Label>
          <Select
            value={value.emissionSourceId || ANY_VALUE}
            onValueChange={(v) =>
              onChange({ emissionSourceId: v === ANY_VALUE ? '' : v })
            }
            disabled={value.installationId === '' || sources.isLoading}
          >
            <SelectTrigger>
              <SelectValue placeholder={sources.isLoading ? 'Loading…' : 'Any source'} />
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
        <div className="space-y-1">
          <Label>Pollutant</Label>
          <Select
            value={value.pollutantId || ANY_VALUE}
            onValueChange={(v) =>
              onChange({ pollutantId: v === ANY_VALUE ? '' : v })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Any pollutant" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY_VALUE}>Any pollutant</SelectItem>
              {pollutants.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1 min-w-[140px]">
          <Label>Window</Label>
          <Select
            value={value.window || ANY_VALUE}
            onValueChange={(v) =>
              onChange({ window: v === ANY_VALUE ? '' : (v as AveragingWindow) })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Any" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY_VALUE}>Any window</SelectItem>
              {WINDOWS.map((w) => (
                <SelectItem key={w} value={w}>
                  {AVERAGING_WINDOW_LABELS[w]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1 min-w-[140px]">
          <Label>Quality</Label>
          <Select
            value={value.quality || ANY_VALUE}
            onValueChange={(v) =>
              onChange({ quality: v === ANY_VALUE ? '' : (v as MeasurementQuality) })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Any" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY_VALUE}>Any quality</SelectItem>
              {QUALITIES.map((q) => (
                <SelectItem key={q} value={q}>
                  {MEASUREMENT_QUALITY_LABELS[q]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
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
        <div className="ml-auto flex items-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClearNarrowFilters}
            title="Clear narrow filters"
          >
            <X className="size-4 mr-1" /> Clear
          </Button>
          <ToggleGroup
            type="single"
            value={value.mode}
            onValueChange={(v) => {
              if (v === 'table' || v === 'chart') onChange({ mode: v })
            }}
            className="border rounded-md"
          >
            <ToggleGroupItem value="table" aria-label="Table view">
              <TableIcon className="size-4" />
            </ToggleGroupItem>
            <ToggleGroupItem
              value="chart"
              aria-label="Chart view"
              disabled={!canSwitchToChart}
              title={canSwitchToChart ? undefined : 'Pick a source and pollutant'}
            >
              <BarChart3 className="size-4" />
            </ToggleGroupItem>
          </ToggleGroup>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onExport}
            disabled={exportDisabled}
          >
            <Download className="size-4 mr-1" /> CSV
          </Button>
        </div>
      </div>
    </div>
  )
}
