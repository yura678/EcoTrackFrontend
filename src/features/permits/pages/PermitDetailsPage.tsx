import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Archive, CheckCircle2, Edit2, Trash2, XOctagon } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { EmissionLimit, PermitStatus } from '@domain/permit'
import { PageHeader } from '@/shared/layout/PageHeader'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { LoadingState } from '@/shared/feedback/LoadingState'
import { ErrorState } from '@/shared/feedback/ErrorState'
import { ConfirmDialog } from '@/shared/feedback/ConfirmDialog'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { PermitFormDialog } from '../components/PermitFormDialog'
import { useActivatePermit } from '../hooks/useActivatePermit'
import { useArchivePermit } from '../hooks/useArchivePermit'
import { useDeletePermit } from '../hooks/useDeletePermit'
import { useRevokePermit } from '../hooks/useRevokePermit'

const statusVariant = (s: PermitStatus): 'default' | 'secondary' | 'destructive' | 'outline' => {
  if (s === 'Active') return 'default'
  if (s === 'Draft') return 'secondary'
  if (s === 'Revoked') return 'destructive'
  return 'outline'
}

const limitColumns: readonly ColumnDef<EmissionLimit>[] = [
  {
    key: 'pollutant',
    header: 'Pollutant',
    cell: (l) => l.pollutant ? `${l.pollutant.code} — ${l.pollutant.name}` : '—',
  },
  {
    key: 'target',
    header: 'Target',
    cell: (l) =>
      l.emissionSourceId ? (
        <Link
          to={`/emission-sources/${l.emissionSourceId}`}
          className="text-primary hover:underline font-mono text-xs"
        >
          {l.emissionSourceCode ?? l.emissionSourceId}
        </Link>
      ) : (
        <span className="text-muted-foreground">Whole installation</span>
      ),
    width: '180px',
  },
  {
    key: 'value',
    header: 'Value',
    cell: (l) => `${l.value} ${l.unit?.symbol ?? ''}`,
    width: '140px',
  },
  {
    key: 'type',
    header: 'Type',
    cell: (l) => <Badge variant="outline">{l.limitType}</Badge>,
    width: '130px',
  },
  {
    key: 'period',
    header: 'Period',
    cell: (l) => l.period,
    width: '110px',
  },
  {
    key: 'validity',
    header: 'Validity',
    cell: (l) =>
      `${format(l.validFrom, 'yyyy-MM-dd')} → ${l.validTo ? format(l.validTo, 'yyyy-MM-dd') : '∞'}`,
    width: '220px',
  },
]

export default function PermitDetailsPage() {
  const navigate = useNavigate()
  const { id = '' } = useParams()
  const permitId = Id<'Permit'>(id)
  const fetch = useUseCase((c) => c.permitRepository.getById)
  const permit = useQuery({
    queryKey: ['permits', 'detail', permitId],
    queryFn: async () => R.getOrThrow(await fetch(permitId)),
    enabled: !!id,
  })

  const activateMutation = useActivatePermit()
  const archiveMutation = useArchivePermit()
  const revokeMutation = useRevokePermit()
  const deleteMutation = useDeletePermit()

  const [editOpen, setEditOpen] = useState(false)
  const [confirmActivate, setConfirmActivate] = useState(false)
  const [confirmArchive, setConfirmArchive] = useState(false)
  const [confirmRevoke, setConfirmRevoke] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (permit.isError) return <ErrorState onRetry={() => void permit.refetch()} />
  if (permit.isLoading || !permit.data) return <LoadingState />
  const p = permit.data

  return (
    <>
      <PageHeader
        title={p.number}
        description={`${p.permitType} permit — ${p.authority}`}
        actions={
          <>
            {(p.status === 'Draft' || p.status === 'Active') ? (
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                <Edit2 className="mr-2 size-4" /> Edit
              </Button>
            ) : null}
            {p.status === 'Draft' ? (
              <Button variant="outline" onClick={() => setConfirmActivate(true)}>
                <CheckCircle2 className="mr-2 size-4" /> Activate
              </Button>
            ) : null}
            {p.status === 'Active' ? (
              <>
                <Button variant="outline" onClick={() => setConfirmArchive(true)}>
                  <Archive className="mr-2 size-4" /> Archive
                </Button>
                <Button variant="destructive" onClick={() => setConfirmRevoke(true)}>
                  <XOctagon className="mr-2 size-4" /> Revoke
                </Button>
              </>
            ) : null}
            {p.status === 'Draft' ? (
              <Button variant="destructive" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="mr-2 size-4" /> Delete
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
            <CardDescription>Permit metadata.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Number</span>
              <span className="font-mono">{p.number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Type</span>
              <Badge variant="outline">{p.permitType}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <Badge variant={statusVariant(p.status)}>{p.status}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Authority</span>
              <span className="text-right">{p.authority}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Issued at</span>
              <span>{format(p.issuedAt, 'yyyy-MM-dd')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Valid until</span>
              <span>{format(p.validUntil, 'yyyy-MM-dd')}</span>
            </div>
            {p.notes ? (
              <div className="pt-2 border-t">
                <span className="text-muted-foreground block mb-1">Notes</span>
                <p className="text-foreground whitespace-pre-wrap">{p.notes}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Installation</CardTitle>
            <CardDescription>The installation this permit covers.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm">
            <Link to={`/installations/${p.installationId}`} className="text-primary hover:underline">
              {p.installationName ?? p.installationId}
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Emission limits</CardTitle>
          <CardDescription>{p.limits.length} limit(s) defined.</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={limitColumns}
            rows={p.limits}
            rowKey={(l) => l.id}
            emptyTitle="No limits"
            emptyDescription="Edit the permit to add emission limits."
          />
        </CardContent>
      </Card>

      <PermitFormDialog open={editOpen} onOpenChange={setEditOpen} initial={p} />

      <ConfirmDialog
        open={confirmActivate}
        onOpenChange={setConfirmActivate}
        title={`Activate permit ${p.number}?`}
        description="The permit becomes Active and starts enforcing its emission limits."
        confirmLabel="Activate"
        onConfirm={() => {
          activateMutation.mutate(p.id)
          setConfirmActivate(false)
        }}
      />

      <ConfirmDialog
        open={confirmArchive}
        onOpenChange={setConfirmArchive}
        title={`Archive permit ${p.number}?`}
        description="The permit is moved out of active enforcement but stays in the archive."
        confirmLabel="Archive"
        onConfirm={() => {
          archiveMutation.mutate(p.id)
          setConfirmArchive(false)
        }}
      />

      <ConfirmDialog
        open={confirmRevoke}
        onOpenChange={setConfirmRevoke}
        title={`Revoke permit ${p.number}?`}
        description="Revocation terminates the permit immediately. This is a regulatory action and cannot be undone."
        variant="destructive"
        confirmLabel="Revoke"
        onConfirm={() => {
          revokeMutation.mutate(p.id)
          setConfirmRevoke(false)
        }}
      />

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete draft permit ${p.number}?`}
        description="Only draft permits can be deleted. Active permits must be archived or revoked instead."
        variant="destructive"
        confirmLabel="Delete"
        onConfirm={() => {
          deleteMutation.mutate(p.id, {
            onSuccess: () => navigate('/permits'),
          })
          setConfirmDelete(false)
        }}
      />
    </>
  )
}
