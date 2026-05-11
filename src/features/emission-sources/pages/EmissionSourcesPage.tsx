import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { Edit2, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { EmissionMedium, EmissionSource } from '@domain/emission-source'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { DataTablePagination } from '@/shared/tables/DataTablePagination'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Label } from '@/shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { Switch } from '@/shared/ui/switch'
import { EmptyState } from '@/shared/feedback/EmptyState'
import { ConfirmDialog } from '@/shared/feedback/ConfirmDialog'
import { InstallationPicker } from '../components/InstallationPicker'
import { EmissionSourceFormDialog } from '../components/EmissionSourceFormDialog'
import { useDeleteEmissionSource } from '../hooks/useDeleteEmissionSource'
import { useRestoreEmissionSource } from '../hooks/useRestoreEmissionSource'

const PAGE_SIZE = 20

type MediumFilter = 'All' | EmissionMedium

const MEDIUM_OPTIONS: readonly MediumFilter[] = ['All', 'Air', 'Water']

const parseMedium = (raw: string | null): MediumFilter =>
  raw === 'Air' || raw === 'Water' ? raw : 'All'

export default function EmissionSourcesPage() {
  const [params, setParams] = useSearchParams()
  const siteId = params.get('siteId') ?? ''
  const installationId = params.get('installationId') ?? ''
  const page = Number(params.get('page') ?? '1')
  const mediumFilter = parseMedium(params.get('medium'))
  const showDeleted = params.get('showDeleted') === '1'

  const fetch = useUseCase((c) => c.emissionSourceRepository.getPage)
  const query = useQuery({
    queryKey: ['emission-sources', 'list', installationId, page, mediumFilter, showDeleted],
    queryFn: async () =>
      R.getOrThrow(
        await fetch({
          installationId: Id<'Installation'>(installationId),
          page,
          pageSize: PAGE_SIZE,
          medium: mediumFilter === 'All' ? undefined : mediumFilter,
          includeDeleted: showDeleted,
        }),
      ),
    enabled: installationId !== '',
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })

  const deleteMutation = useDeleteEmissionSource()
  const restoreMutation = useRestoreEmissionSource()

  const [createOpen, setCreateOpen] = useState(false)
  const [toEdit, setToEdit] = useState<EmissionSource | null>(null)
  const [toDelete, setToDelete] = useState<EmissionSource | null>(null)
  const [toRestore, setToRestore] = useState<EmissionSource | null>(null)

  // Functional form so chained calls in the same event handler (e.g. InstallationPicker
  // invokes onSiteChange then onInstallationChange synchronously) compose correctly instead
  // of clobbering each other through a stale `params` closure.
  const updateParam = (next: Record<string, string | null>) => {
    setParams((prev) => {
      const merged = new URLSearchParams(prev)
      for (const [key, value] of Object.entries(next)) {
        if (value === null || value === '') {
          merged.delete(key)
        } else {
          merged.set(key, value)
        }
      }
      return merged
    })
  }

  const setPage = (p: number) => updateParam({ page: String(p) })

  const columns: readonly ColumnDef<EmissionSource>[] = [
    {
      key: 'code',
      header: 'Code',
      cell: (s) => (
        <Link to={`/emission-sources/${s.id}`} className="text-primary hover:underline font-mono text-xs">
          {s.code}
        </Link>
      ),
      width: '160px',
    },
    {
      key: 'medium',
      header: 'Medium',
      cell: (s) => (
        <Badge variant={s.medium === 'Air' ? 'default' : 'secondary'}>{s.medium}</Badge>
      ),
      width: '100px',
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
      width: '120px',
    },
    {
      key: 'specific',
      header: 'Specifics',
      cell: (s) =>
        s.medium === 'Air'
          ? `H=${s.stackHeightMeters}m, D=${s.stackDiameterMeters}m`
          : `Receiver: ${s.receiver}`,
    },
    {
      key: 'status',
      header: 'Status',
      cell: (s) =>
        s.deletedAt ? <Badge variant="destructive">Deleted</Badge> : <Badge>Active</Badge>,
      width: '100px',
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
            aria-label="Restore emission source"
          >
            <RotateCcw className="size-4" />
          </Button>
        ) : (
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setToEdit(s)}
              aria-label="Edit emission source"
            >
              <Edit2 className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setToDelete(s)}
              aria-label="Delete emission source"
            >
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        ),
      width: '110px',
    },
  ]

  return (
    <>
      <PageHeader
        title="Emission sources"
        description="Air and water emission outlets"
        actions={
          <>
            <div className="flex items-center gap-2 mr-2">
              <Switch
                id="es-show-deleted"
                checked={showDeleted}
                onCheckedChange={(checked) =>
                  updateParam({ showDeleted: checked ? '1' : null, page: '1' })
                }
              />
              <Label htmlFor="es-show-deleted" className="text-sm font-normal cursor-pointer">
                Show deleted
              </Label>
            </div>
            <Button onClick={() => setCreateOpen(true)} disabled={!installationId}>
              <Plus className="mr-2 size-4" /> New source
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-end gap-3 mb-4">
        <div className="flex-1 min-w-0">
          <InstallationPicker
            siteId={siteId}
            installationId={installationId}
            onSiteChange={(s) => updateParam({ siteId: s, installationId: null, page: '1' })}
            onInstallationChange={(i) => updateParam({ installationId: i, page: '1' })}
          />
        </div>
        <div className="space-y-1 min-w-[160px]">
          <Label>Medium</Label>
          <Select
            value={mediumFilter}
            onValueChange={(v) => updateParam({ medium: v === 'All' ? null : v, page: '1' })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MEDIUM_OPTIONS.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {!installationId ? (
        <EmptyState
          title="Choose installation"
          description="Select a site and installation to list its emission sources."
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={query.data?.items}
            isLoading={query.isLoading}
            isError={query.isError}
            onRetry={() => void query.refetch()}
            rowKey={(s) => s.id}
            emptyTitle="No emission sources"
            emptyDescription="Create the first emission source for this installation."
          />
          {query.data ? (
            <DataTablePagination
              page={query.data.page}
              pageSize={query.data.pageSize}
              totalCount={query.data.totalCount}
              onPageChange={setPage}
            />
          ) : null}
        </>
      )}

      <EmissionSourceFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        installationId={installationId ? Id<'Installation'>(installationId) : undefined}
      />

      <EmissionSourceFormDialog
        open={toEdit !== null}
        onOpenChange={(o) => !o && setToEdit(null)}
        initial={toEdit ?? undefined}
      />

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={`Delete source ${toDelete?.code}?`}
        description="The source is soft-deleted. Sources with measurements or limits cannot be deleted."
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
        title={`Restore source ${toRestore?.code}?`}
        description="The source will reappear in active listings."
        confirmLabel="Restore"
        onConfirm={() => {
          if (toRestore) restoreMutation.mutate(toRestore.id)
          setToRestore(null)
        }}
      />
    </>
  )
}
