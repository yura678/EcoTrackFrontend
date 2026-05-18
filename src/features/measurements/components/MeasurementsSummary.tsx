import { formatDistanceToNow } from 'date-fns'
import { Card, CardContent } from '@/shared/ui/card'
import { Skeleton } from '@/shared/ui/skeleton'
import type { MeasurementSummary } from '@application/measurement/ports/MeasurementRepository'

interface Props {
  readonly summary: MeasurementSummary | undefined
  readonly isLoading: boolean
}

const percent = (numerator: number, denominator: number): string => {
  if (denominator === 0) return '0%'
  return `${Math.round((numerator / denominator) * 100)}%`
}

const fmt = (v: number | null, unit: string | null): string => {
  if (v === null) return '—'
  const decimals = Math.abs(v) < 10 ? 3 : Math.abs(v) < 1000 ? 2 : 0
  return `${v.toFixed(decimals)}${unit ? ` ${unit}` : ''}`
}

export const MeasurementsSummary = ({ summary, isLoading }: Props) => {
  if (isLoading && !summary) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
    )
  }
  if (!summary) return null

  const validPct = percent(summary.validRows, summary.totalRows)
  const nonRepPct = percent(summary.nonRepresentativeRows, summary.totalRows)

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
      <Card>
        <CardContent className="p-4 space-y-1">
          <div className="text-xs text-muted-foreground uppercase tracking-wide">Coverage</div>
          <div className="text-2xl font-semibold tabular-nums">
            {summary.totalRows.toLocaleString()} <span className="text-sm font-normal text-muted-foreground">rows</span>
          </div>
          <div className="text-xs text-muted-foreground">
            <span className="text-foreground font-medium">{validPct}</span> valid ·{' '}
            <span className={summary.nonRepresentativeRows > 0 ? 'text-destructive' : ''}>
              {nonRepPct}
            </span>{' '}
            non-representative
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-1">
          <div className="text-xs text-muted-foreground uppercase tracking-wide">Value statistics</div>
          <div className="grid grid-cols-3 gap-1 text-sm tabular-nums">
            <div>
              <div className="text-xs text-muted-foreground">Min</div>
              <div>{fmt(summary.minValue, summary.unitSymbol)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Avg</div>
              <div className="font-semibold">{fmt(summary.avgValue, summary.unitSymbol)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Max</div>
              <div>{fmt(summary.maxValue, summary.unitSymbol)}</div>
            </div>
          </div>
          {summary.unitSymbol === null && summary.totalRows > 0 ? (
            <div className="text-xs text-muted-foreground">
              Pin a pollutant to see proper unit symbol
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-1">
          <div className="text-xs text-muted-foreground uppercase tracking-wide">Freshness</div>
          {summary.latestWindowEnd ? (
            <>
              <div className="text-sm">
                Last window ends{' '}
                <span className="font-medium">
                  {formatDistanceToNow(summary.latestWindowEnd, { addSuffix: true })}
                </span>
              </div>
              <div className="text-xs text-muted-foreground">
                {summary.latestWindowEnd.toLocaleString()}
              </div>
            </>
          ) : (
            <div className="text-sm text-muted-foreground">No data</div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
