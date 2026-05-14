import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { format } from 'date-fns'
import { Archive, CheckCircle2, Edit2, Plus, Trash2, XOctagon } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { Permit, PermitStatus } from '@domain/permit'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { DataTablePagination } from '@/shared/tables/DataTablePagination'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/feedback/EmptyState'
import { ConfirmDialog } from '@/shared/feedback/ConfirmDialog'
import { InstallationPicker } from '@features/emission-sources/components/InstallationPicker'
import { PermitFormDialog } from '../components/PermitFormDialog'
import { useActivatePermit } from '../hooks/useActivatePermit'
import { useArchivePermit } from '../hooks/useArchivePermit'
import { useDeletePermit } from '../hooks/useDeletePermit'
import { useRevokePermit } from '../hooks/useRevokePermit'

const PAGE_SIZE = 20

const statusVariant = (s: PermitStatus): 'default' | 'secondary' | 'destructive' | 'outline' => {
  if (s === 'Active') return 'default'
  if (s === 'Draft') return 'secondary'
  if (s === 'Revoked') return 'destructive'
  return 'outline'
}

export default function PermitsPage() {
  const [params, setParams] = useSearchParams()
  const siteId = params.get('siteId') ?? ''
  const installationId = params.get('installationId') ?? ''
  const page = Number(params.get('page') ?? '1')

  const fetch = useUseCase((c) => c.permitRepository.getPage)
  const query = useQuery({
    queryKey: ['permits', 'list', installationId, page],
    queryFn: async () =>
      R.getOrThrow(
        await fetch({
          installationId: Id<'Installation'>(installationId),
          page,
          pageSize: PAGE_SIZE,
        }),
      ),
    enabled: installationId !== '',
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })

  const activateMutation = useActivatePermit()
  const archiveMutation = useArchivePermit()
  const revokeMutation = useRevokePermit()
  const deleteMutation = useDeletePermit()

  const [createOpen, setCreateOpen] = useState(false)
  const [toEdit, setToEdit] = useState<Permit | null>(null)
  const [toActivate, setToActivate] = useState<Permit | null>(null)
  const [toArchive, setToArchive] = useState<Permit | null>(null)
  const [toRevoke, setToRevoke] = useState<Permit | null>(null)
  const [toDelete, setToDelete] = useState<Permit | null>(null)

  // Functional form keeps chained URL updates (InstallationPicker triggers two callbacks
  // back-to-back) from clobbering each other through a stale params closure.
  const updateParam = (next: Record<string, string | null>) => {
    setParams((prev) => {
      const merged = new URLSearchParams(prev)
      for (const [key, value] of Object.entries(next)) {
        if (value === null || value === '') merged.delete(key)
        else merged.set(key, value)
      }
      return merged
    })
  }

  const columns: readonly ColumnDef<Permit>[] = [
    {
      key: 'number',
      header: 'Number',
      cell: (p) => (
        <Link
          to={`/permits/${p.id}`}
          className="text-primary hover:underline font-mono text-xs"
        >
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
      cell: (p) => <Badge variant={statusVariant(p.status)}>{p.status}</Badge>,
      width: '110px',
    },
    {
      key: 'issued',
      header: 'Issued',
      cell: (p) => format(p.issuedAt, 'yyyy-MM-dd'),
      width: '120px',
    },
    {
      key: 'validUntil',
      header: 'Valid until',
      cell: (p) => format(p.validUntil, 'yyyy-MM-dd'),
      width: '120px',
    },
    {
      key: 'authority',
      header: 'Authority',
      cell: (p) => p.authority,
    },
    {
      key: 'limits',
      header: 'Limits',
      cell: (p) => p.limits.length,
      width: '80px',
    },
    {
      key: 'actions',
      header: '',
      cell: (p) => (
        <div className="flex gap-1 justify-end">
          {p.status === 'Draft' || p.status === 'Active' ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setToEdit(p)}
              aria-label="Edit permit"
            >
              <Edit2 className="size-4" />
            </Button>
          ) : null}
          {p.status === 'Draft' ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setToActivate(p)}
              aria-label="Activate permit"
            >
              <CheckCircle2 className="size-4 text-emerald-600" />
            </Button>
          ) : null}
          {p.status === 'Active' ? (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setToArchive(p)}
                aria-label="Archive permit"
              >
                <Archive className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setToRevoke(p)}
                aria-label="Revoke permit"
              >
                <XOctagon className="size-4 text-destructive" />
              </Button>
            </>
          ) : null}
          {p.status === 'Draft' ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setToDelete(p)}
              aria-label="Delete permit"
            >
              <Trash2 className="size-4 text-destructive" />
            </Button>
          ) : null}
        </div>
      ),
      width: '160px',
    },
  ]

  return (
    <>
      <PageHeader
        title="Permits"
        description="Environmental permits and emission limits"
        actions={
          <Button onClick={() => setCreateOpen(true)} disabled={!installationId}>
            <Plus className="mr-2 size-4" /> New permit
          </Button>
        }
      />

      <InstallationPicker
        siteId={siteId}
        installationId={installationId}
        onSiteChange={(s) => updateParam({ siteId: s, installationId: null, page: '1' })}
        onInstallationChange={(i) => updateParam({ installationId: i, page: '1' })}
      />

      {!installationId ? (
        <EmptyState
          title="Choose installation"
          description="Select a site and installation to list its permits."
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={query.data?.items}
            isLoading={query.isLoading}
            isError={query.isError}
            onRetry={() => void query.refetch()}
            rowKey={(p) => p.id}
            emptyTitle="No permits"
            emptyDescription="Create the first permit for this installation."
          />
          {query.data ? (
            <DataTablePagination
              page={query.data.page}
              pageSize={query.data.pageSize}
              totalCount={query.data.totalCount}
              onPageChange={(p) => updateParam({ page: String(p) })}
            />
          ) : null}
        </>
      )}

      <PermitFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        installationId={installationId ? Id<'Installation'>(installationId) : undefined}
      />

      <PermitFormDialog
        open={toEdit !== null}
        onOpenChange={(o) => !o && setToEdit(null)}
        initial={toEdit ?? undefined}
      />

      <ConfirmDialog
        open={toActivate !== null}
        onOpenChange={(o) => !o && setToActivate(null)}
        title={`Activate permit ${toActivate?.number}?`}
        description="The permit becomes Active and starts enforcing its emission limits."
        confirmLabel="Activate"
        onConfirm={() => {
          if (toActivate) activateMutation.mutate(toActivate.id)
          setToActivate(null)
        }}
      />

      <ConfirmDialog
        open={toArchive !== null}
        onOpenChange={(o) => !o && setToArchive(null)}
        title={`Archive permit ${toArchive?.number}?`}
        description="The permit is moved out of active enforcement but stays in the archive for audit."
        confirmLabel="Archive"
        onConfirm={() => {
          if (toArchive) archiveMutation.mutate(toArchive.id)
          setToArchive(null)
        }}
      />

      <ConfirmDialog
        open={toRevoke !== null}
        onOpenChange={(o) => !o && setToRevoke(null)}
        title={`Revoke permit ${toRevoke?.number}?`}
        description="Revocation terminates the permit immediately. This is a regulatory action and cannot be undone."
        variant="destructive"
        confirmLabel="Revoke"
        onConfirm={() => {
          if (toRevoke) revokeMutation.mutate(toRevoke.id)
          setToRevoke(null)
        }}
      />

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={`Delete draft permit ${toDelete?.number}?`}
        description="Only draft permits can be deleted. Active permits must be archived or revoked instead."
        variant="destructive"
        confirmLabel="Delete"
        onConfirm={() => {
          if (toDelete) deleteMutation.mutate(toDelete.id)
          setToDelete(null)
        }}
      />
    </>
  )
}
