import { format } from 'date-fns'
import { ArrowDown, ArrowUp, ArrowUpDown, Copy, ExternalLink, MoreHorizontal, Replace } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import type { Measurement } from '@domain/measurement'
import { MEASUREMENT_QUALITY_LABELS } from '@domain/compliance/labels'
import type {
  MeasurementSort,
  SortDirection,
} from '@application/measurement/ports/MeasurementRepository'
import { Badge } from '@/shared/ui/badge'
import { Progress } from '@/shared/ui/progress'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/shared/ui/hover-card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/feedback/EmptyState'

interface Props {
  readonly rows: readonly Measurement[] | undefined
  readonly isLoading: boolean
  readonly sort: MeasurementSort
  readonly direction: SortDirection
  readonly hideSourcePollutant: boolean
  readonly onSortChange: (sort: MeasurementSort, direction: SortDirection) => void
  readonly onRowClick: (row: Measurement) => void
  readonly onReject: (row: Measurement) => void
  readonly emptyTitle?: string
  readonly emptyDescription?: string
}

const WINDOW_BADGE: Record<string, string> = {
  Minute1: 'M1',
  Minute10: 'M10',
  HalfHour: 'M30',
  Hour1: 'H1',
  Hour24: 'H24',
  Month1: 'Mo',
  Year1: 'Yr',
}

const qualityVariant = (q: Measurement['quality']) =>
  q === 'Valid'
    ? 'default'
    : q === 'Calibration' || q === 'Maintenance' || q === 'Substituted'
      ? 'secondary'
      : q === 'Invalid'
        ? 'destructive'
        : 'outline'

interface SortableHeaderProps {
  readonly column: MeasurementSort
  readonly currentSort: MeasurementSort
  readonly currentDirection: SortDirection
  readonly onChange: (sort: MeasurementSort, direction: SortDirection) => void
  readonly children: React.ReactNode
  readonly align?: 'left' | 'right'
}

const SortableHeader = ({
  column,
  currentSort,
  currentDirection,
  onChange,
  children,
  align,
}: SortableHeaderProps) => {
  const isActive = currentSort === column
  const Icon = !isActive ? ArrowUpDown : currentDirection === 'Desc' ? ArrowDown : ArrowUp
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1 hover:text-foreground ${align === 'right' ? 'flex-row-reverse' : ''}`}
      onClick={() =>
        onChange(
          column,
          isActive ? (currentDirection === 'Desc' ? 'Asc' : 'Desc') : 'Desc',
        )
      }
    >
      <span>{children}</span>
      <Icon className="size-3 opacity-60" />
    </button>
  )
}

export const MeasurementsTable = ({
  rows,
  isLoading,
  sort,
  direction,
  hideSourcePollutant,
  onSortChange,
  onRowClick,
  onReject,
  emptyTitle,
  emptyDescription,
}: Props) => {
  if (isLoading && !rows) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    )
  }
  if (!rows || rows.length === 0) {
    return (
      <EmptyState
        title={emptyTitle ?? 'No measurements'}
        description={emptyDescription ?? 'No rows match the current filter.'}
      />
    )
  }

  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead style={{ width: '200px' }}>
              <SortableHeader
                column="WindowEnd"
                currentSort={sort}
                currentDirection={direction}
                onChange={onSortChange}
              >
                Window end
              </SortableHeader>
            </TableHead>
            {!hideSourcePollutant ? (
              <TableHead style={{ width: '180px' }}>Source / Pollutant</TableHead>
            ) : null}
            <TableHead className="text-right">
              <SortableHeader
                column="Value"
                currentSort={sort}
                currentDirection={direction}
                onChange={onSortChange}
                align="right"
              >
                Value
              </SortableHeader>
            </TableHead>
            <TableHead style={{ width: '180px' }}>
              <SortableHeader
                column="DataAvailability"
                currentSort={sort}
                currentDirection={direction}
                onChange={onSortChange}
              >
                Availability
              </SortableHeader>
            </TableHead>
            <TableHead style={{ width: '160px' }}>
              <SortableHeader
                column="Quality"
                currentSort={sort}
                currentDirection={direction}
                onChange={onSortChange}
              >
                Quality
              </SortableHeader>
            </TableHead>
            <TableHead style={{ width: '60px' }} />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((m) => (
            <TableRow
              key={m.id}
              onClick={() => onRowClick(m)}
              className="cursor-pointer hover:bg-muted/50"
            >
              <TableCell>
                <div className="font-mono text-sm">
                  {format(m.windowEnd, 'yyyy-MM-dd HH:mm')}
                </div>
                <div className="mt-0.5">
                  <Badge variant="outline" className="text-xs px-1.5 py-0">
                    {WINDOW_BADGE[m.window] ?? m.window}
                  </Badge>
                </div>
              </TableCell>
              {!hideSourcePollutant ? (
                <TableCell>
                  <div className="font-mono text-sm">{m.emissionSourceCode}</div>
                  <div className="text-xs text-muted-foreground">{m.pollutantCode}</div>
                </TableCell>
              ) : null}
              <TableCell className="text-right">
                <div className="font-mono tabular-nums">
                  {m.value.toFixed(3)}{' '}
                  <span className="text-muted-foreground">{m.unitSymbol}</span>
                </div>
                {m.normalizedValue !== null ? (
                  <div className="text-xs text-muted-foreground tabular-nums">
                    {m.normalizedValue.toFixed(3)} @ O₂ ref
                  </div>
                ) : null}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Progress value={Math.round(m.dataAvailability * 100)} className="h-1.5 flex-1" />
                  <span className="text-xs tabular-nums w-12 text-right">
                    {Math.round(m.dataAvailability * 100)}%
                  </span>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {m.validPointsCount}/{m.expectedPointsCount}
                  {!m.isRepresentative ? (
                    <span className="text-destructive ml-2">non-rep</span>
                  ) : null}
                </div>
              </TableCell>
              <TableCell>
                {m.quality === 'Substituted' && m.substitutionReason ? (
                  <HoverCard>
                    <HoverCardTrigger asChild>
                      <span className="inline-flex items-center gap-1 cursor-default">
                        <Badge variant={qualityVariant(m.quality)}>
                          <Replace className="size-3 mr-1" />
                          {MEASUREMENT_QUALITY_LABELS[m.quality]}
                        </Badge>
                      </span>
                    </HoverCardTrigger>
                    <HoverCardContent className="w-72 text-sm space-y-1">
                      <div className="font-medium">Substitution</div>
                      <div className="text-xs text-muted-foreground">
                        By: {m.substitutedBy ?? '—'}
                      </div>
                      <div>{m.substitutionReason}</div>
                      {m.substitutedAt ? (
                        <div className="text-xs text-muted-foreground">
                          {m.substitutedAt.toLocaleString()}
                        </div>
                      ) : null}
                    </HoverCardContent>
                  </HoverCard>
                ) : (
                  <Badge variant={qualityVariant(m.quality)}>
                    {MEASUREMENT_QUALITY_LABELS[m.quality]}
                  </Badge>
                )}
              </TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="size-8">
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onRowClick(m)}>View details</DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={async () => {
                        await navigator.clipboard.writeText(m.id)
                        toast.success('Measurement ID copied')
                      }}
                    >
                      <Copy className="size-4 mr-2" /> Copy ID
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={`/emission-sources/${m.emissionSourceId}`}>
                        <ExternalLink className="size-4 mr-2" /> View source
                      </Link>
                    </DropdownMenuItem>
                    {m.quality !== 'Invalid' ? (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => onReject(m)}
                        >
                          Reject
                        </DropdownMenuItem>
                      </>
                    ) : null}
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
