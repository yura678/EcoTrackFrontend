import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { Id } from '@domain/shared'
import type { EmissionSource } from '@domain/emission-source'
import { Badge } from '@/shared/ui/badge'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { DataTablePagination } from '@/shared/tables/DataTablePagination'

const PAGE_SIZE = 20

const columns: readonly ColumnDef<EmissionSource>[] = [
  {
    key: 'code',
    header: 'Code',
    cell: (s) => (
      <Link to={`/emission-sources?installationId=${s.installationId}`} className="text-primary hover:underline">
        <span className="font-mono">{s.code}</span>
      </Link>
    ),
    width: '140px',
  },
  {
    key: 'medium',
    header: 'Medium',
    cell: (s) => (
      <Badge variant={s.medium === 'Air' ? 'secondary' : 'default'}>{s.medium}</Badge>
    ),
    width: '90px',
  },
  {
    key: 'coords',
    header: 'Coordinates',
    cell: (s) => (s.coords ? `${s.coords.lat.toFixed(4)}, ${s.coords.lng.toFixed(4)}` : '—'),
    width: '200px',
  },
  {
    key: 'flow',
    header: 'Design flow',
    cell: (s) => s.designFlowRate.toFixed(2),
    width: '140px',
  },
]

export const InstallationEmissionSourcesTab = ({ installationId }: { installationId: Id<'Installation'> }) => {
  const [page, setPage] = useState(1)
  const fetch = useUseCase((c) => c.emissionSourceRepository.getPage)
  const { data, isLoading } = useQuery({
    queryKey: ['installations', 'sources', installationId, page],
    queryFn: async () => R.getOrThrow(await fetch({ installationId, page, pageSize: PAGE_SIZE })),
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  })

  return (
    <div>
      <DataTable
        columns={columns}
        rows={data?.items}
        isLoading={isLoading}
        rowKey={(s) => s.id}
        emptyTitle="No emission sources"
        emptyDescription="Create them in the Emission sources section."
      />
      {data && data.totalCount > 0 ? (
        <DataTablePagination
          page={page}
          pageSize={PAGE_SIZE}
          totalCount={data.totalCount}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  )
}
