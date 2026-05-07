import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { format } from 'date-fns'
import { CheckCircle2, XCircle } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { DataTablePagination } from '@/shared/tables/DataTablePagination'
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/feedback/ConfirmDialog'
import type { Enterprise, EnterpriseStatus } from '@domain/enterprise'
import { useApproveEnterprise } from '../hooks/useApproveEnterprise'
import { RejectEnterpriseDialog } from '../components/RejectEnterpriseDialog'

const PAGE_SIZE = 20

const statusVariant = (s: EnterpriseStatus) =>
  s === 'Active' ? 'default' : s === 'Pending' ? 'secondary' : 'destructive'

export default function EnterprisesPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') ?? 'all'
  const page = Number(params.get('page') ?? '1')

  const fetchAll = useUseCase((c) => c.enterpriseRepository.getPage)
  const fetchPending = useUseCase((c) => c.enterpriseRepository.getPending)

  const query = useQuery({
    queryKey: ['enterprises', tab, page],
    queryFn: async () =>
      R.getOrThrow(
        await (tab === 'pending'
          ? fetchPending({ page, pageSize: PAGE_SIZE })
          : fetchAll({ page, pageSize: PAGE_SIZE })),
      ),
  })

  const approveMutation = useApproveEnterprise()
  const [toApprove, setToApprove] = useState<Enterprise | null>(null)
  const [toReject, setToReject] = useState<Enterprise | null>(null)

  const columns: readonly ColumnDef<Enterprise>[] = [
    { key: 'name', header: 'Name', cell: (e) => e.name },
    {
      key: 'edrpou',
      header: 'EDRPOU',
      cell: (e) => <span className="font-mono text-xs">{e.edrpou}</span>,
      width: '140px',
    },
    {
      key: 'status',
      header: 'Status',
      cell: (e) => <Badge variant={statusVariant(e.status)}>{e.status}</Badge>,
      width: '120px',
    },
    {
      key: 'created',
      header: 'Created',
      cell: (e) => format(e.createdAt, 'yyyy-MM-dd'),
      width: '140px',
    },
    {
      key: 'decided',
      header: 'Decision at',
      cell: (e) => (e.approvalDecisionAt ? format(e.approvalDecisionAt, 'yyyy-MM-dd') : '—'),
      width: '140px',
    },
    {
      key: 'actions',
      header: '',
      // Status can flip freely: Active → Reject (override approval), Rejected → Approve
      // (re-instate), Pending → either. Buttons hide for the current state to avoid no-op
      // round-trips.
      cell: (e) => (
        <div className="flex gap-1 justify-end">
          {e.status !== 'Active' ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setToApprove(e)}
              aria-label="Approve enterprise"
              title="Approve enterprise"
            >
              <CheckCircle2 className="size-4 text-emerald-600" />
            </Button>
          ) : null}
          {e.status !== 'Rejected' ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setToReject(e)}
              aria-label="Reject enterprise"
              title="Reject enterprise"
            >
              <XCircle className="size-4 text-destructive" />
            </Button>
          ) : null}
        </div>
      ),
      width: '120px',
    },
  ]

  return (
    <>
      <PageHeader title="Enterprises" description="System-wide enterprise registry" />
      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v, page: '1' })} className="mb-4">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="pending">Pending approval</TabsTrigger>
        </TabsList>
      </Tabs>
      <DataTable
        columns={columns}
        rows={query.data?.items}
        isLoading={query.isLoading}
        rowKey={(e) => e.id}
      />
      {query.data ? (
        <DataTablePagination
          page={query.data.page}
          pageSize={query.data.pageSize}
          totalCount={query.data.totalCount}
          onPageChange={(p) => setParams({ tab, page: String(p) })}
        />
      ) : null}

      <ConfirmDialog
        open={toApprove !== null}
        onOpenChange={(o) => !o && setToApprove(null)}
        title={`Approve ${toApprove?.name}?`}
        description="Activates the enterprise. Its admin users receive an email with login instructions."
        confirmLabel="Approve"
        onConfirm={() => {
          if (toApprove) approveMutation.mutate(toApprove.id)
          setToApprove(null)
        }}
      />

      <RejectEnterpriseDialog
        open={toReject !== null}
        onOpenChange={(o) => !o && setToReject(null)}
        enterprise={toReject}
      />
    </>
  )
}
