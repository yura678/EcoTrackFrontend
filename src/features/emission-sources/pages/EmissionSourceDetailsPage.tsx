import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Edit2, RotateCcw, Trash2 } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import { PageHeader } from '@/shared/layout/PageHeader'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { LoadingState } from '@/shared/feedback/LoadingState'
import { ErrorState } from '@/shared/feedback/ErrorState'
import { ConfirmDialog } from '@/shared/feedback/ConfirmDialog'
import { LocationPicker } from '@/shared/map/LocationPicker'
import { EmissionSourceFormDialog } from '../components/EmissionSourceFormDialog'
import { useDeleteEmissionSource } from '../hooks/useDeleteEmissionSource'
import { useRestoreEmissionSource } from '../hooks/useRestoreEmissionSource'

export default function EmissionSourceDetailsPage() {
  const navigate = useNavigate()
  const { id = '' } = useParams()
  const sourceId = Id<'EmissionSource'>(id)
  const fetch = useUseCase((c) => c.emissionSourceRepository.getById)
  const source = useQuery({
    queryKey: ['emission-sources', 'detail', sourceId],
    // Always include deleted so navigating to a soft-deleted source from the Show-deleted
    // list still renders details and reaches the Restore button.
    queryFn: async () => R.getOrThrow(await fetch(sourceId, { includeDeleted: true })),
    enabled: !!id,
  })

  const deleteMutation = useDeleteEmissionSource()
  const restoreMutation = useRestoreEmissionSource()

  const [editOpen, setEditOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmRestore, setConfirmRestore] = useState(false)

  if (source.isError) return <ErrorState onRetry={() => void source.refetch()} />
  if (source.isLoading || !source.data) return <LoadingState />
  const s = source.data
  const isDeleted = s.deletedAt !== null

  return (
    <>
      <PageHeader
        title={s.code}
        description={`${s.medium} emission source`}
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
            <CardDescription>Source metadata and design parameters.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Code</span>
              <span className="font-mono">{s.code}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Medium</span>
              <Badge variant={s.medium === 'Air' ? 'default' : 'secondary'}>{s.medium}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Design flow rate</span>
              <span>{s.designFlowRate.toFixed(2)} m³/s</span>
            </div>
            {s.medium === 'Air' ? (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Stack height</span>
                  <span>{s.stackHeightMeters} m</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Stack diameter</span>
                  <span>{s.stackDiameterMeters} m</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Receiver</span>
                <span className="text-right">{s.receiver}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Created</span>
              <span>{format(s.createdAt, 'yyyy-MM-dd HH:mm')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Updated</span>
              <span>{s.updatedAt ? format(s.updatedAt, 'yyyy-MM-dd HH:mm') : '—'}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Location</CardTitle>
            <CardDescription>
              {s.coords
                ? `${s.coords.lat.toFixed(6)}, ${s.coords.lng.toFixed(6)}`
                : 'No coordinates set.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LocationPicker value={s.coords} />
          </CardContent>
        </Card>
      </div>

      <EmissionSourceFormDialog open={editOpen} onOpenChange={setEditOpen} initial={s} />

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete source ${s.code}?`}
        description="The source is soft-deleted. Sources with measurements or limits cannot be deleted."
        variant="destructive"
        confirmLabel="Delete"
        onConfirm={() => {
          deleteMutation.mutate(s.id, {
            onSuccess: () => navigate('/emission-sources'),
          })
          setConfirmDelete(false)
        }}
      />

      <ConfirmDialog
        open={confirmRestore}
        onOpenChange={setConfirmRestore}
        title={`Restore source ${s.code}?`}
        confirmLabel="Restore"
        onConfirm={() => {
          restoreMutation.mutate(s.id)
          setConfirmRestore(false)
        }}
      />
    </>
  )
}
