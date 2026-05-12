import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { Input } from '@/shared/ui/input'
import type { Sector } from '@domain/enterprise'

const columns: readonly ColumnDef<Sector>[] = [
  {
    key: 'code',
    header: 'Code',
    cell: (s) => <span className="font-mono text-xs">{s.code}</span>,
    width: '160px',
  },
  { key: 'name', header: 'Name', cell: (s) => s.name },
]

export default function SectorsPage() {
  const fetch = useUseCase((c) => c.sectorRepository.listAll)
  const { data = [], isLoading } = useQuery({
    queryKey: ['sectors', 'list'],
    queryFn: async () => R.getOrThrow(await fetch()),
    staleTime: 5 * 60_000,
  })
  const [q, setQ] = useState('')
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return data
    return data.filter(
      (s) => s.code.toLowerCase().includes(term) || s.name.toLowerCase().includes(term),
    )
  }, [data, q])

  return (
    <>
      <PageHeader title="Sectors" description="Industrial sectors classification" />
      <div className="mb-3 max-w-xs">
        <Input placeholder="Search code or name…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <DataTable
        columns={columns}
        rows={filtered}
        isLoading={isLoading}
        rowKey={(s) => s.id}
        emptyTitle="No sectors"
        emptyDescription={q ? 'No sectors match your search.' : 'Nothing to display yet.'}
      />
    </>
  )
}
