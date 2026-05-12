import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { Input } from '@/shared/ui/input'
import type { IedCategory } from '@domain/enterprise'

const columns: readonly ColumnDef<IedCategory>[] = [
  {
    key: 'code',
    header: 'Code',
    cell: (c) => <span className="font-mono text-xs font-semibold">{c.code}</span>,
    width: '140px',
  },
  { key: 'description', header: 'Description', cell: (c) => c.description ?? '—' },
]

export default function IedCategoriesPage() {
  const fetch = useUseCase((container) => container.iedCategoryRepository.listAll)
  const { data = [], isLoading } = useQuery({
    queryKey: ['ied-categories', 'list'],
    queryFn: async () => R.getOrThrow(await fetch()),
    staleTime: 5 * 60_000,
  })
  const [q, setQ] = useState('')
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return data
    return data.filter(
      (c) =>
        c.code.toLowerCase().includes(term) ||
        (c.description?.toLowerCase().includes(term) ?? false),
    )
  }, [data, q])

  return (
    <>
      <PageHeader title="IED categories" description="Industrial Emissions Directive categories" />
      <div className="mb-3 max-w-xs">
        <Input placeholder="Search code or description…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <DataTable
        columns={columns}
        rows={filtered}
        isLoading={isLoading}
        rowKey={(c) => c.id}
        emptyTitle="No categories"
        emptyDescription={q ? 'No categories match your search.' : 'Nothing to display yet.'}
      />
    </>
  )
}
