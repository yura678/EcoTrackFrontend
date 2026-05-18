import { format } from 'date-fns'
import {
  Area,
  Brush,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TimeSeriesPoint } from '@domain/measurement'
import { Card, CardContent } from '@/shared/ui/card'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/feedback/EmptyState'

interface Props {
  readonly points: readonly TimeSeriesPoint[] | undefined
  readonly isLoading: boolean
  readonly unitSymbol: string | null
}

interface ChartPoint {
  readonly time: number
  readonly value: number
  readonly availability: number
}

const toChartPoints = (points: readonly TimeSeriesPoint[]): readonly ChartPoint[] =>
  points.map((p) => ({
    time: p.bucketStart.getTime(),
    value: p.value,
    availability:
      p.totalPointsCount === 0 ? 0 : p.validPointsCount / p.totalPointsCount,
  }))

const formatTime = (t: number) => format(new Date(t), 'MM-dd HH:mm')

const TooltipContent = ({
  active,
  payload,
  unitSymbol,
}: {
  active?: boolean
  payload?: Array<{ payload: ChartPoint }>
  unitSymbol: string | null
}) => {
  if (!active || !payload || payload.length === 0) return null
  const p = payload[0].payload
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md space-y-0.5">
      <div className="font-medium">{format(new Date(p.time), 'yyyy-MM-dd HH:mm')}</div>
      <div className="tabular-nums">
        Value: <span className="font-medium">{p.value.toFixed(3)}</span>
        {unitSymbol ? ` ${unitSymbol}` : ''}
      </div>
      <div className="tabular-nums text-muted-foreground">
        Availability: {Math.round(p.availability * 100)}%
      </div>
    </div>
  )
}

export default function MeasurementsChart({ points, isLoading, unitSymbol }: Props) {
  if (isLoading && (!points || points.length === 0)) {
    return <Skeleton className="h-96 w-full" />
  }
  if (!points || points.length === 0) {
    return (
      <EmptyState
        title="No time-series data"
        description="No measurements in this range for the chosen source and pollutant."
      />
    )
  }

  const data = toChartPoints(points)

  return (
    <Card>
      <CardContent className="p-4">
        <div className="h-96 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={[...data]} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
              <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
              <XAxis
                dataKey="time"
                tickFormatter={formatTime}
                tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
                stroke="var(--color-border)"
                minTickGap={40}
              />
              <YAxis
                tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
                stroke="var(--color-border)"
                label={
                  unitSymbol
                    ? {
                        value: unitSymbol,
                        angle: -90,
                        position: 'insideLeft',
                        style: { fontSize: 11, fill: 'var(--color-muted-foreground)' },
                      }
                    : undefined
                }
              />
              <Tooltip
                content={<TooltipContent unitSymbol={unitSymbol} />}
                cursor={{ stroke: 'var(--color-muted-foreground)', strokeOpacity: 0.3 }}
              />
              <Area
                type="monotone"
                dataKey="availability"
                yAxisId={1}
                stroke="transparent"
                fill="var(--color-muted)"
                fillOpacity={0.25}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="var(--color-chart-1)"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: 'var(--color-chart-1)' }}
                isAnimationActive={false}
              />
              <Brush
                dataKey="time"
                tickFormatter={formatTime}
                height={24}
                stroke="var(--color-chart-1)"
                fill="var(--color-card)"
                travellerWidth={10}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
