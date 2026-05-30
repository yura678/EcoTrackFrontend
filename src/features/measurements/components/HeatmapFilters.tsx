import { useEffect, useRef } from 'react'
import { format, subDays } from 'date-fns'
import type { AggregationFunc } from '@domain/measurement'
import type { Pollutant } from '@domain/emission-source'
import { Label } from '@/shared/ui/label'
import { Input } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { dayInMs } from '@domain/shared'

export interface HeatmapFilterValues {
  readonly pollutantId: string | null
  readonly from: Date
  readonly to: Date
  readonly aggregation: AggregationFunc
}

interface Props {
  readonly value: HeatmapFilterValues
  readonly onChange: (next: Partial<HeatmapFilterValues>) => void
  readonly pollutants: readonly Pollutant[]
}

const AGGREGATIONS: readonly { value: AggregationFunc; label: string }[] = [
  { value: 'Average', label: 'Average' },
  { value: 'Max', label: 'Max' },
  { value: 'Min', label: 'Min' },
  { value: 'Sum', label: 'Sum' },
  { value: 'P95', label: '95th percentile' },
]

const DEBOUNCE_MS = 400

const toInputDate = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm")

export const HeatmapFilters = ({ value, onChange, pollutants }: Props) => {
  const fromRef = useRef<HTMLInputElement>(null)
  const toRef = useRef<HTMLInputElement>(null)
  const fromTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const toTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Uncontrolled inputs + DOM-level sync: writing to ref.current.value does not trigger
  // a render and does not fight the user's typing the way a controlled-state mirror would.
  useEffect(() => {
    if (fromRef.current) fromRef.current.value = toInputDate(value.from)
  }, [value.from])
  useEffect(() => {
    if (toRef.current) toRef.current.value = toInputDate(value.to)
  }, [value.to])

  const handleFrom = (next: string) => {
    if (fromTimer.current) clearTimeout(fromTimer.current)
    fromTimer.current = setTimeout(() => {
      const parsed = new Date(next)
      if (!isNaN(parsed.getTime())) onChange({ from: parsed })
    }, DEBOUNCE_MS)
  }

  const handleTo = (next: string) => {
    if (toTimer.current) clearTimeout(toTimer.current)
    toTimer.current = setTimeout(() => {
      const parsed = new Date(next)
      if (!isNaN(parsed.getTime())) onChange({ to: parsed })
    }, DEBOUNCE_MS)
  }

  const rangeDays = Math.ceil((value.to.getTime() - value.from.getTime()) / dayInMs)
  const exceeded = rangeDays > 31

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
      <div className="space-y-1">
        <Label>Pollutant</Label>
        <Select
          value={value.pollutantId ?? ''}
          onValueChange={(v) => onChange({ pollutantId: v || null })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Choose pollutant…" />
          </SelectTrigger>
          <SelectContent>
            {pollutants.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name} ({p.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label>From</Label>
        <Input
          ref={fromRef}
          type="datetime-local"
          defaultValue={toInputDate(value.from)}
          onChange={(e) => handleFrom(e.target.value)}
        />
      </div>
      <div className="space-y-1">
        <Label>To</Label>
        <Input
          ref={toRef}
          type="datetime-local"
          defaultValue={toInputDate(value.to)}
          onChange={(e) => handleTo(e.target.value)}
        />
        {exceeded ? (
          <p className="text-xs text-destructive">Range must not exceed 31 days.</p>
        ) : null}
      </div>
      <div className="space-y-1">
        <Label>Aggregation</Label>
        <Select
          value={value.aggregation}
          onValueChange={(v) => onChange({ aggregation: v as AggregationFunc })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {AGGREGATIONS.map((a) => (
              <SelectItem key={a.value} value={a.value}>
                {a.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const defaultHeatmapFilters = (): HeatmapFilterValues => ({
  pollutantId: null,
  from: subDays(new Date(), 7),
  to: new Date(),
  aggregation: 'Average',
})
