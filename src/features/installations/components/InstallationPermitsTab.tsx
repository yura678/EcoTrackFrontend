import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { Plus } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { Id } from '@domain/shared'
import type { Permit, PermitStatus } from '@domain/permit'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { DataTablePagination } from '@/shared/tables/DataTablePagination'
import { PermitFormDialog } from '@features/permits/components/PermitFormDialog'

const PAGE_SIZE = 20

const permitStatusVariant = (s: PermitStatus): 'default' | 'secondary' | 'destructive' | 'outline' => {
  if (s === 'Active') return 'default'
  if (s === 'Draft') return 'secondary'
  if (s === 'Revoked') return 'destructive'
  return 'outline'
}

const columns: readonly ColumnDef<Permit>[] = [
  {
    key: 'number',
    header: 'Number',
    cell: (p) => (
      <Link to={`/permits/${p.id}`} className="text-primary hover:underline font-mono">
        {p.number}
      </Link>
    ),
    width: '160px',
  },
  {
    key: 'type',
    header: 'Type',
    cell: (p) => <Badge variant="outline">{p.permitType}</Badge>,
    width: '110px',
  },
  {
    key: 'status',
    header: 'Status',
    cell: (p) => <Badge variant={permitStatusVariant(p.status)}>{p.status}</Badge>,
    width: '110px',
  },
  {
    key: 'authority',
    header: 'Issuing authority',
    cell: (p) => p.authority,
  },
  {
    key: 'validity',
    header: 'Validity',
    cell: (p) =>
      `${format(p.issuedAt, 'yyyy-MM-dd')} → ${format(p.validUntil, 'yyyy-MM-dd')}`,
    width: '220px',
  },
  {
    key: 'limits',
    header: 'Limits',
    cell: (p) => p.limits.length,
    width: '80px',
  },
]

export const InstallationPermitsTab = ({ installationId }: { installationId: Id<'Installation'> }) => {
  const [page, setPage] = useState(1)
  const [addOpen, setAddOpen] = useState(false)
  const fetch = useUseCase((c) => c.permitRepository.getPage)
  const { data, isLoading } = useQuery({
    queryKey: ['installations', 'permits', installationId, page],
    queryFn: async () =>
      R.getOrThrow(await fetch({ installationId, page, pageSize: PAGE_SIZE })),
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  })

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="mr-2 size-4" /> Add permit
        </Button>
      </div>
      <DataTable
        columns={columns}
        rows={data?.items}
        isLoading={isLoading}
        rowKey={(p) => p.id}
        emptyTitle="No permits"
        emptyDescription="Issue the first permit for this installation."
      />
      {data && data.totalCount > 0 ? (
        <DataTablePagination
          page={page}
          pageSize={PAGE_SIZE}
          totalCount={data.totalCount}
          onPageChange={setPage}
        />
      ) : null}

      <PermitFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        installationId={installationId}
      />
    </div>
  )
}
