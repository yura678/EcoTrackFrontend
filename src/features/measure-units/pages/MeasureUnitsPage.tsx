import { useMemo, useState } from 'react'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { Badge } from '@/shared/ui/badge'
import { Input } from '@/shared/ui/input'
import type { MeasureUnit } from '@domain/emission-source'
import { MEASURE_UNIT_DIMENSION_LABELS } from '@domain/emission-source'
import { useMeasureUnitsQuery } from '../hooks/useMeasureUnitsQuery'

const columns: readonly ColumnDef<MeasureUnit>[] = [
  {
    key: 'symbol',
    header: 'Symbol',
    cell: (u) => <span className="font-mono">{u.symbol}</span>,
    width: '120px',
  },
  {
    key: 'dimension',
    header: 'Dimension',
    cell: (u) => <Badge variant="secondary">{MEASURE_UNIT_DIMENSION_LABELS[u.dimension]}</Badge>,
    width: '200px',
  },
  { key: 'factor', header: 'To base factor', cell: (u) => u.toBaseFactor, width: '160px' },
  {
    key: 'created',
    header: 'Created',
    cell: (u) => u.createdAt.toISOString().slice(0, 10),
    width: '140px',
  },
]

export default function MeasureUnitsPage() {
  const { data = [], isLoading } = useMeasureUnitsQuery()
  const [q, setQ] = useState('')
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return data
    return data.filter(
      (u) =>
        u.symbol.toLowerCase().includes(term) ||
        MEASURE_UNIT_DIMENSION_LABELS[u.dimension].toLowerCase().includes(term),
    )
  }, [data, q])

  return (
    <>
      <PageHeader title="Measure units" description="Reference catalog of units used in measurements" />
      <div className="mb-3 max-w-xs">
        <Input placeholder="Search symbol or dimension…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <DataTable
        columns={columns}
        rows={filtered}
        isLoading={isLoading}
        rowKey={(u) => u.id}
        emptyTitle="No units"
        emptyDescription={q ? 'No units match your search.' : 'Nothing to display yet.'}
      />
    </>
  )
}
