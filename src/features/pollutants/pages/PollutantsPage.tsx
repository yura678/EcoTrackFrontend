import { useMemo, useState } from 'react'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { Badge } from '@/shared/ui/badge'
import { Input } from '@/shared/ui/input'
import type { Pollutant } from '@domain/emission-source'
import { POLLUTANT_CATEGORY_LABELS, POLLUTANT_MEDIA_LABELS } from '@domain/emission-source'
import { usePollutantsQuery } from '../hooks/usePollutantsQuery'
import { useMeasureUnitsQuery } from '@features/measure-units/hooks/useMeasureUnitsQuery'
import { PollutantDetailsDialog } from '../components/PollutantDetailsDialog'

export default function PollutantsPage() {
  const { data = [], isLoading } = usePollutantsQuery()
  const { data: units = [] } = useMeasureUnitsQuery()
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState<Pollutant | null>(null)

  const unitSymbols = useMemo(() => new Map(units.map((u) => [u.id, u.symbol])), [units])

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return data
    return data.filter(
      (p) =>
        p.code.toLowerCase().includes(term) ||
        p.name.toLowerCase().includes(term) ||
        (p.casNumber?.toLowerCase().includes(term) ?? false),
    )
  }, [data, q])

  const columns: readonly ColumnDef<Pollutant>[] = [
    {
      key: 'code',
      header: 'Code',
      cell: (p) => <span className="font-mono text-xs">{p.code}</span>,
      width: '110px',
    },
    { key: 'name', header: 'Name', cell: (p) => p.name },
    { key: 'cas', header: 'CAS', cell: (p) => p.casNumber ?? '—', width: '130px' },
    {
      key: 'category',
      header: 'Category',
      cell: (p) => <Badge variant="secondary">{POLLUTANT_CATEGORY_LABELS[p.category]}</Badge>,
      width: '150px',
    },
    {
      key: 'media',
      header: 'Media',
      cell: (p) => <Badge variant="outline">{POLLUTANT_MEDIA_LABELS[p.media]}</Badge>,
      width: '110px',
    },
    {
      key: 'unit',
      header: 'Unit',
      cell: (p) => unitSymbols.get(p.canonicalUnitId) ?? '—',
      width: '90px',
    },
  ]

  return (
    <>
      <PageHeader title="Pollutants" description="Reference catalog of monitored pollutants" />
      <div className="mb-3 max-w-xs">
        <Input placeholder="Search code, name, CAS…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <DataTable
        columns={columns}
        rows={filtered}
        isLoading={isLoading}
        rowKey={(p) => p.id}
        onRowClick={(p) => setSelected(p)}
        emptyTitle="No pollutants"
        emptyDescription={q ? 'No pollutants match your search.' : 'Nothing to display yet.'}
      />
      <PollutantDetailsDialog
        pollutant={selected}
        canonicalUnitSymbol={selected ? unitSymbols.get(selected.canonicalUnitId) : undefined}
        open={selected !== null}
        onOpenChange={(o) => !o && setSelected(null)}
      />
    </>
  )
}
