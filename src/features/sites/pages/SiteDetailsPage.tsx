import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Edit2, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import { INSTALLATION_STATUS_LABELS, type Installation, type InstallationStatus } from '@domain/enterprise'
import { PageHeader } from '@/shared/layout/PageHeader'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { LoadingState } from '@/shared/feedback/LoadingState'
import { ErrorState } from '@/shared/feedback/ErrorState'
import { ConfirmDialog } from '@/shared/feedback/ConfirmDialog'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { LocationPicker } from '@/shared/map/LocationPicker'
import { SiteFormDialog } from '../components/SiteFormDialog'
import { useDeleteSite } from '../hooks/useDeleteSite'
import { useRestoreSite } from '../hooks/useRestoreSite'
import { InstallationFormDialog } from '@features/installations/components/InstallationFormDialog'

const statusVariant = (s: InstallationStatus): 'default' | 'secondary' | 'destructive' | 'outline' => {
  if (s === 'Operating') return 'default'
  if (s === 'TemporarilyShutDown') return 'secondary'
  if (s === 'Decommissioned') return 'destructive'
  return 'outline'
}

export default function SiteDetailsPage() {
  const navigate = useNavigate()
  const { id = '' } = useParams()
  const siteId = Id<'Site'>(id)
  const fetchSite = useUseCase((c) => c.siteRepository.getById)
  const fetchInstallations = useUseCase((c) => c.installationRepository.listForSite)
  const site = useQuery({
    queryKey: ['sites', 'detail', siteId],
    // Always ask the backend to include soft-deleted — otherwise navigating to a deleted
    // site (from the "Show deleted" list) would 404 and the Restore button could never
    // be reached. Active sites pass through the same code path with no behavior change.
    queryFn: async () => R.getOrThrow(await fetchSite(siteId, { includeDeleted: true })),
    enabled: !!id,
  })
  const installations = useQuery({
    queryKey: ['installations', 'forSite', siteId],
    queryFn: async () => R.getOrThrow(await fetchInstallations(siteId)),
    enabled: !!id,
  })

  const deleteMutation = useDeleteSite()
  const restoreMutation = useRestoreSite()

  const [editOpen, setEditOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmRestore, setConfirmRestore] = useState(false)
  const [addInstallationOpen, setAddInstallationOpen] = useState(false)

  if (site.isError) return <ErrorState onRetry={() => void site.refetch()} />
  if (site.isLoading || !site.data) return <LoadingState />
  const s = site.data
  const isDeleted = s.deletedAt !== null

  const installationColumns: readonly ColumnDef<Installation>[] = [
    {
      key: 'name',
      header: 'Name',
      cell: (i) => (
        <Link to={`/installations/${i.id}`} className="text-primary hover:underline">
          {i.name}
        </Link>
      ),
    },
    {
      key: 'category',
      header: 'IED category',
      cell: (i) => i.iedCategory?.code ?? '—',
      width: '140px',
    },
    {
      key: 'status',
      header: 'Status',
      cell: (i) => <Badge variant={statusVariant(i.status)}>{INSTALLATION_STATUS_LABELS[i.status]}</Badge>,
      width: '180px',
    },
    {
      key: 'updated',
      header: 'Updated',
      cell: (i) => (i.updatedAt ? format(i.updatedAt, 'yyyy-MM-dd HH:mm') : '—'),
      width: '160px',
    },
  ]

  return (
    <>
      <PageHeader
        title={s.name}
        description={s.address}
        actions={
          <>
            {isDeleted ? (
              <Button variant="outline" onClick={() => setConfirmRestore(true)}>
                <RotateCcw className="mr-2 size-4" /> Restore
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setEditOpen(true)}>
                  <Edit2 className="mr-2 size-4" /> Edit
                </Button>
                <Button variant="destructive" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="mr-2 size-4" /> Delete
                </Button>
              </>
            )}
          </>
        }
      />
      {isDeleted ? (
        <Badge variant="destructive" className="mb-4">
          Deleted at {format(s.deletedAt!, 'yyyy-MM-dd HH:mm')}
        </Badge>
      ) : null}

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="installations">Installations ({installations.data?.length ?? 0})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Details</CardTitle>
                <CardDescription>Site metadata.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Address</span><span className="text-right">{s.address}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Sanitary zone</span><span>{s.sanitaryZoneRadiusMeters ? `${s.sanitaryZoneRadiusMeters} m` : '—'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Elevation</span><span>{s.elevation != null ? `${s.elevation} m` : '—'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Created</span><span>{format(s.createdAt, 'yyyy-MM-dd HH:mm')}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Updated</span><span>{s.updatedAt ? format(s.updatedAt, 'yyyy-MM-dd HH:mm') : '—'}</span></div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Location</CardTitle>
                <CardDescription>
                  {s.coords ? `${s.coords.lat.toFixed(6)}, ${s.coords.lng.toFixed(6)}` : 'No coordinates set.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <LocationPicker value={s.coords} sanitaryZoneRadiusMeters={s.sanitaryZoneRadiusMeters} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="installations" className="mt-4 space-y-3">
          <div className="flex justify-end">
            <Button onClick={() => setAddInstallationOpen(true)} disabled={isDeleted}>
              <Plus className="mr-2 size-4" /> Add installation
            </Button>
          </div>
          <DataTable
            columns={installationColumns}
            rows={installations.data}
            isLoading={installations.isLoading}
            rowKey={(i) => i.id}
            emptyTitle="No installations"
            emptyDescription="Create the first installation in this site."
          />
        </TabsContent>
      </Tabs>

      <SiteFormDialog open={editOpen} onOpenChange={setEditOpen} initial={s} />

      <InstallationFormDialog
        open={addInstallationOpen}
        onOpenChange={setAddInstallationOpen}
        siteId={siteId}
      />

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete site ${s.name}?`}
        description="The site is soft-deleted. Sites with operating installations cannot be deleted — decommission them first."
        variant="destructive"
        confirmLabel="Delete"
        onConfirm={() => {
          deleteMutation.mutate(s.id, {
            onSuccess: () => navigate('/sites'),
          })
          setConfirmDelete(false)
        }}
      />

      <ConfirmDialog
        open={confirmRestore}
        onOpenChange={setConfirmRestore}
        title={`Restore site ${s.name}?`}
        confirmLabel="Restore"
        onConfirm={() => {
          restoreMutation.mutate(s.id)
          setConfirmRestore(false)
        }}
      />
    </>
  )
}
