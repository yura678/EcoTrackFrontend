import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { format } from 'date-fns'
import { Edit2, Plus, Trash2 } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { DeviceStatus, MonitoringDevice } from '@domain/monitoring'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { DataTablePagination } from '@/shared/tables/DataTablePagination'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/feedback/EmptyState'
import { ConfirmDialog } from '@/shared/feedback/ConfirmDialog'
import { InstallationPicker } from '@features/emission-sources/components/InstallationPicker'
import { MonitoringDeviceFormDialog } from '../components/MonitoringDeviceFormDialog'
import { useDeleteMonitoringDevice } from '../hooks/useDeleteMonitoringDevice'

const PAGE_SIZE = 20

const statusVariant = (s: DeviceStatus): 'default' | 'secondary' | 'destructive' | 'outline' => {
  if (s === 'Operational') return 'default'
  if (s === 'Offline') return 'secondary'
  if (s === 'Decommissioned') return 'destructive'
  return 'outline'
}

export default function DevicesPage() {
  const [params, setParams] = useSearchParams()
  const siteId = params.get('siteId') ?? ''
  const installationId = params.get('installationId') ?? ''
  const page = Number(params.get('page') ?? '1')

  const fetch = useUseCase((c) => c.monitoringDeviceRepository.getPage)
  const query = useQuery({
    queryKey: ['devices', 'list', installationId, page],
    queryFn: async () =>
      R.getOrThrow(await fetch(Id<'Installation'>(installationId), page, PAGE_SIZE)),
    enabled: installationId !== '',
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })

  const deleteMutation = useDeleteMonitoringDevice()

  const [createOpen, setCreateOpen] = useState(false)
  const [toEdit, setToEdit] = useState<MonitoringDevice | null>(null)
  const [toDelete, setToDelete] = useState<MonitoringDevice | null>(null)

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

  const columns: readonly ColumnDef<MonitoringDevice>[] = [
    {
      key: 'serial',
      header: 'Serial',
      cell: (d) => (
        <Link
          to={`/devices/${d.id}`}
          className="text-primary hover:underline font-mono text-xs"
        >
          {d.serialNumber}
        </Link>
      ),
      width: '160px',
    },
    {
      key: 'model',
      header: 'Model',
      cell: (d) => d.model,
    },
    {
      key: 'type',
      header: 'Type',
      cell: (d) => <Badge variant="outline">{d.type}</Badge>,
      width: '110px',
    },
    {
      key: 'status',
      header: 'Status',
      cell: (d) => <Badge variant={statusVariant(d.status)}>{d.status}</Badge>,
      width: '140px',
    },
    {
      key: 'source',
      header: 'Source',
      cell: (d) =>
        d.emissionSourceId ? (
          <Link
            to={`/emission-sources/${d.emissionSourceId}`}
            className="text-primary hover:underline font-mono text-xs"
          >
            {d.emissionSourceCode ?? d.emissionSourceId}
          </Link>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
      width: '160px',
    },
    {
      key: 'installed',
      header: 'Installed',
      cell: (d) => (d.installedAt ? format(d.installedAt, 'yyyy-MM-dd') : '—'),
      width: '120px',
    },
    {
      key: 'actions',
      header: '',
      cell: (d) => (
        <div className="flex gap-1 justify-end">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setToEdit(d)}
            aria-label="Edit device"
          >
            <Edit2 className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setToDelete(d)}
            aria-label="Delete device"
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
        title="Monitoring devices"
        description="Continuous emission monitoring devices"
        actions={
          <Button onClick={() => setCreateOpen(true)} disabled={!installationId}>
            <Plus className="mr-2 size-4" /> New device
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
          description="Select a site and installation to list its devices."
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={query.data?.items}
            isLoading={query.isLoading}
            isError={query.isError}
            onRetry={() => void query.refetch()}
            rowKey={(d) => d.id}
            emptyTitle="No monitoring devices"
            emptyDescription="Register the first device for this installation."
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

      <MonitoringDeviceFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        installationId={installationId ? Id<'Installation'>(installationId) : undefined}
      />

      <MonitoringDeviceFormDialog
        open={toEdit !== null}
        onOpenChange={(o) => !o && setToEdit(null)}
        initial={toEdit ?? undefined}
      />

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={`Delete device ${toDelete?.serialNumber}?`}
        description="Devices with any recorded measurements cannot be deleted — decommission them instead."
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
