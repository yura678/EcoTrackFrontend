import type { ReactNode } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'
import { Skeleton } from '@/shared/ui/skeleton'
import { Checkbox } from '@/shared/ui/checkbox'
import { EmptyState } from '@/shared/feedback/EmptyState'
import { ErrorState } from '@/shared/feedback/ErrorState'

export interface ColumnDef<T> {
  readonly key: string
  readonly header: ReactNode
  readonly cell: (row: T) => ReactNode
  readonly width?: string
  readonly className?: string
}

interface Props<T> {
  readonly columns: readonly ColumnDef<T>[]
  readonly rows: readonly T[] | undefined
  readonly isLoading?: boolean
  readonly isError?: boolean
  readonly onRetry?: () => void
  readonly rowKey: (row: T) => string
  readonly onRowClick?: (row: T) => void
  readonly emptyTitle?: string
  readonly emptyDescription?: string
  // Selection (opt-in): provide `selectedKeys` to render a leading checkbox column and highlight
  // selected rows. Rows for which `isRowSelectable` returns false get no checkbox and are left out
  // of the header select-all. Tables that don't pass `selectedKeys` are unchanged.
  readonly selectedKeys?: ReadonlySet<string>
  readonly onToggleRow?: (key: string, checked: boolean) => void
  readonly onToggleAll?: (checked: boolean) => void
  readonly isRowSelectable?: (row: T) => boolean
}

export const DataTable = <T,>({
  columns,
  rows,
  isLoading,
  isError,
  onRetry,
  rowKey,
  onRowClick,
  emptyTitle,
  emptyDescription,
  selectedKeys,
  onToggleRow,
  onToggleAll,
  isRowSelectable,
}: Props<T>) => {
  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    )
  }
  // Distinguish failure from emptiness: a failed fetch shows an explicit error + retry rather
  // than the misleading "No records" empty state.
  if (isError) {
    return <ErrorState description="The list could not be loaded." onRetry={onRetry} />
  }
  if (!rows || rows.length === 0) {
    return (
      <EmptyState
        title={emptyTitle ?? 'No records'}
        description={emptyDescription ?? 'Nothing to display yet.'}
      />
    )
  }

  const selectable = selectedKeys !== undefined
  const selectableRows = selectable
    ? rows.filter((r) => (isRowSelectable ? isRowSelectable(r) : true))
    : []
  const selectedCount = selectableRows.filter((r) => selectedKeys!.has(rowKey(r))).length
  const headerChecked: boolean | 'indeterminate' =
    selectableRows.length > 0 && selectedCount === selectableRows.length
      ? true
      : selectedCount > 0
        ? 'indeterminate'
        : false

  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            {selectable ? (
              <TableHead style={{ width: '44px' }}>
                <Checkbox
                  checked={headerChecked}
                  onCheckedChange={(v) => onToggleAll?.(v === true)}
                  disabled={selectableRows.length === 0}
                  aria-label="Select all"
                />
              </TableHead>
            ) : null}
            {columns.map((c) => (
              <TableHead key={c.key} className={c.className} style={c.width ? { width: c.width } : undefined}>
                {c.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const key = rowKey(row)
            const isSelected = selectable && selectedKeys!.has(key)
            const rowSelectable = selectable && (isRowSelectable ? isRowSelectable(row) : true)
            return (
              <TableRow
                key={key}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={
                  [onRowClick ? 'cursor-pointer hover:bg-muted/50' : '', isSelected ? 'bg-muted/40' : '']
                    .filter(Boolean)
                    .join(' ') || undefined
                }
              >
                {selectable ? (
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    {rowSelectable ? (
                      <Checkbox
                        checked={selectedKeys!.has(key)}
                        onCheckedChange={(v) => onToggleRow?.(key, v === true)}
                        aria-label="Select row"
                      />
                    ) : null}
                  </TableCell>
                ) : null}
                {columns.map((c) => (
                  <TableCell key={c.key} className={c.className}>
                    {c.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
