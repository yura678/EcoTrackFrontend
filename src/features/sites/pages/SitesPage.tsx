import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { Site } from '@domain/enterprise'
import { useActiveEnterpriseId } from '@stores/session.store'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { EmptyState } from '@/shared/feedback/EmptyState'
import { ConfirmDialog } from '@/shared/feedback/ConfirmDialog'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Label } from '@/shared/ui/label'
import { Switch } from '@/shared/ui/switch'
import { SiteFormDialog } from '../components/SiteFormDialog'
import { useDeleteSite } from '../hooks/useDeleteSite'
import { useRestoreSite } from '../hooks/useRestoreSite'

export default function SitesPage() {
  const enterpriseId = useActiveEnterpriseId()
  const [showDeleted, setShowDeleted] = useState(false)
  const fetch = useUseCase((c) => c.siteRepository.listForEnterprise)
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['sites', 'list', enterpriseId, showDeleted],
    queryFn: async () => R.getOrThrow(await fetch(enterpriseId!, { includeDeleted: showDeleted })),
    enabled: enterpriseId !== null,
    staleTime: 60_000,
  })

  const deleteMutation = useDeleteSite()
  const restoreMutation = useRestoreSite()

  const [createOpen, setCreateOpen] = useState(false)
  const [toDelete, setToDelete] = useState<Site | null>(null)
  const [toRestore, setToRestore] = useState<Site | null>(null)

  const columns: readonly ColumnDef<Site>[] = [
    {
      key: 'name',
      header: 'Name',
      cell: (s) => (
        <Link to={`/sites/${s.id}`} className="text-primary hover:underline">
          {s.name}
        </Link>
      ),
    },
    { key: 'address', header: 'Address', cell: (s) => s.address },
    {
      key: 'coords',
      header: 'Coordinates',
      cell: (s) => (s.coords ? `${s.coords.lat.toFixed(4)}, ${s.coords.lng.toFixed(4)}` : '—'),
      width: '180px',
    },
    {
      key: 'zone',
      header: 'Sanitary zone',
      cell: (s) => (s.sanitaryZoneRadiusMeters ? `${s.sanitaryZoneRadiusMeters} m` : '—'),
      width: '140px',
    },
    {
      key: 'status',
      header: 'Status',
      cell: (s) =>
        s.deletedAt ? <Badge variant="destructive">Deleted</Badge> : <Badge>Active</Badge>,
      width: '110px',
    },
    {
      key: 'actions',
      header: '',
      cell: (s) =>
        s.deletedAt ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setToRestore(s)}
            aria-label="Restore site"
          >
            <RotateCcw className="size-4" />
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setToDelete(s)}
            aria-label="Delete site"
          >
            <Trash2 className="size-4 text-destructive" />
          </Button>
        ),
      width: '60px',
    },
  ]

  return (
    <>
      <PageHeader
        title="Sites"
        description="Industrial facilities of your enterprise"
        actions={
          enterpriseId ? (
            <>
              <div className="flex items-center gap-2 mr-2">
                <Switch id="sites-show-deleted" checked={showDeleted} onCheckedChange={setShowDeleted} />
                <Label htmlFor="sites-show-deleted" className="text-sm font-normal cursor-pointer">
                  Show deleted
                </Label>
              </div>
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="mr-2 size-4" /> New site
              </Button>
            </>
          ) : undefined
        }
      />
      {!enterpriseId ? (
        <EmptyState title="No active enterprise" description="Switch to an enterprise to list its sites." />
      ) : (
        <DataTable
          columns={columns}
          rows={data}
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
          rowKey={(s) => s.id}
        />
      )}

      <SiteFormDialog open={createOpen} onOpenChange={setCreateOpen} />

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={`Delete site ${toDelete?.name}?`}
        description="The site is soft-deleted. Sites with operating installations cannot be deleted — decommission them first."
        variant="destructive"
        confirmLabel="Delete"
        onConfirm={() => {
          if (toDelete) deleteMutation.mutate(toDelete.id)
          setToDelete(null)
        }}
      />

      <ConfirmDialog
        open={toRestore !== null}
        onOpenChange={(o) => !o && setToRestore(null)}
        title={`Restore site ${toRestore?.name}?`}
        description="The site will reappear in active listings."
        confirmLabel="Restore"
        onConfirm={() => {
          if (toRestore) restoreMutation.mutate(toRestore.id)
          setToRestore(null)
        }}
      />
    </>
  )
}
