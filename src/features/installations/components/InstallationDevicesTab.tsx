import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { Plus } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { Id } from '@domain/shared'
import type { DeviceStatus, MonitoringDevice } from '@domain/monitoring'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { DataTablePagination } from '@/shared/tables/DataTablePagination'
import { MonitoringDeviceFormDialog } from '@features/monitoring-devices/components/MonitoringDeviceFormDialog'

const PAGE_SIZE = 20

const statusVariant = (s: DeviceStatus): 'default' | 'secondary' | 'destructive' | 'outline' => {
  if (s === 'Operational') return 'default'
  if (s === 'Offline') return 'secondary'
  if (s === 'Decommissioned') return 'destructive'
  return 'outline'
}

const columns: readonly ColumnDef<MonitoringDevice>[] = [
  {
    key: 'serial',
    header: 'Serial',
    cell: (d) => (
      <Link to={`/devices/${d.id}`} className="text-primary hover:underline">
        <span className="font-mono">{d.serialNumber}</span>
      </Link>
    ),
    width: '180px',
  },
  { key: 'model', header: 'Model', cell: (d) => d.model, width: '200px' },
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
    key: 'installed',
    header: 'Installed',
    cell: (d) => (d.installedAt ? format(d.installedAt, 'yyyy-MM-dd') : '—'),
    width: '120px',
  },
]

export const InstallationDevicesTab = ({ installationId }: { installationId: Id<'Installation'> }) => {
  const [page, setPage] = useState(1)
  const [addOpen, setAddOpen] = useState(false)
  const fetch = useUseCase((c) => c.monitoringDeviceRepository.getPage)
  const { data, isLoading } = useQuery({
    queryKey: ['installations', 'devices', installationId, page],
    queryFn: async () => R.getOrThrow(await fetch(installationId, page, PAGE_SIZE)),
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  })

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="mr-2 size-4" /> Add device
        </Button>
      </div>
      <DataTable
        columns={columns}
        rows={data?.items}
        isLoading={isLoading}
        rowKey={(d) => d.id}
        emptyTitle="No monitoring devices"
        emptyDescription="Register the first monitoring device for this installation."
      />
      {data && data.totalCount > 0 ? (
        <DataTablePagination
          page={page}
          pageSize={PAGE_SIZE}
          totalCount={data.totalCount}
          onPageChange={setPage}
        />
      ) : null}

      <MonitoringDeviceFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        installationId={installationId}
      />
    </div>
  )
}
