import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Edit2, KeyRound, Plus, Trash2 } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type {
  CalibrationRecord,
  DeviceStatus,
  DevicePollutantCapability,
} from '@domain/monitoring'
import { PageHeader } from '@/shared/layout/PageHeader'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { LoadingState } from '@/shared/feedback/LoadingState'
import { ErrorState } from '@/shared/feedback/ErrorState'
import { ConfirmDialog } from '@/shared/feedback/ConfirmDialog'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { MonitoringDeviceFormDialog } from '../components/MonitoringDeviceFormDialog'
import { RotateSecretDialog } from '../components/RotateSecretDialog'
import { useDeleteMonitoringDevice } from '../hooks/useDeleteMonitoringDevice'
import { useRotateIngestionSecret } from '../hooks/useRotateIngestionSecret'
import { CalibrationRecordFormDialog } from '@features/calibration-records/components/CalibrationRecordFormDialog'
import { DevicePollutantCapabilityFormDialog } from '@features/device-pollutant-capabilities/components/DevicePollutantCapabilityFormDialog'
import { useDeleteDevicePollutantCapability } from '@features/device-pollutant-capabilities/hooks/useDeleteDevicePollutantCapability'

const statusVariant = (s: DeviceStatus): 'default' | 'secondary' | 'destructive' | 'outline' => {
  if (s === 'Operational') return 'default'
  if (s === 'Offline') return 'secondary'
  if (s === 'Decommissioned') return 'destructive'
  return 'outline'
}



export default function DeviceDetailsPage() {
  const navigate = useNavigate()
  const { id = '' } = useParams()
  const deviceId = Id<'MonitoringDevice'>(id)

  const fetchDevice = useUseCase((c) => c.monitoringDeviceRepository.getById)
  const fetchCaps = useUseCase((c) => c.devicePollutantCapabilityRepository.listForDevice)
  const fetchCals = useUseCase((c) => c.calibrationRecordRepository.listForDevice)

  const device = useQuery({
    queryKey: ['devices', 'detail', deviceId],
    queryFn: async () => R.getOrThrow(await fetchDevice(deviceId)),
    enabled: !!id,
  })
  const caps = useQuery({
    queryKey: ['devices', deviceId, 'capabilities'],
    queryFn: async () => R.getOrThrow(await fetchCaps(deviceId)),
    enabled: !!id,
  })
  const cals = useQuery({
    queryKey: ['devices', deviceId, 'calibrations'],
    queryFn: async () => R.getOrThrow(await fetchCals(deviceId)),
    enabled: !!id,
  })

  const deleteMutation = useDeleteMonitoringDevice()
  const rotateMutation = useRotateIngestionSecret()
  const deleteCapabilityMutation = useDeleteDevicePollutantCapability()

  const [editOpen, setEditOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [shownSecret, setShownSecret] = useState<string | null>(null)
  const [addCalibrationOpen, setAddCalibrationOpen] = useState(false)
  const [calibrationToEdit, setCalibrationToEdit] = useState<CalibrationRecord | null>(null)
  const [addCapabilityOpen, setAddCapabilityOpen] = useState(false)
  const [capabilityToEdit, setCapabilityToEdit] = useState<DevicePollutantCapability | null>(null)
  const [capabilityToDelete, setCapabilityToDelete] = useState<DevicePollutantCapability | null>(null)

  const capabilityColumns: readonly ColumnDef<DevicePollutantCapability>[] = [
    {
      key: 'pollutant',
      header: 'Pollutant',
      cell: (c) => c.pollutant ? `${c.pollutant.code} — ${c.pollutant.name}` : '—',
    },
    {
      key: 'range',
      header: 'Range',
      cell: (c) => `${c.rangeMin} – ${c.rangeMax} ${c.rangeUnit?.symbol ?? ''}`.trim(),
      width: '200px',
    },
    {
      key: 'accuracy',
      header: 'Accuracy',
      cell: (c) => c.accuracyClass ?? '—',
      width: '140px',
    },
    {
      key: 'interval',
      header: 'Interval',
      cell: (c) => `${c.expectedIntervalMinutes} min`,
      width: '110px',
    },
    {
      key: 'actions',
      header: '',
      cell: (c) => (
        <div className="flex gap-1 justify-end">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCapabilityToEdit(c)}
            aria-label="Edit capability"
          >
            <Edit2 className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCapabilityToDelete(c)}
            aria-label="Delete capability"
          >
            <Trash2 className="size-4 text-destructive" />
          </Button>
        </div>
      ),
      width: '100px',
    },
  ]

  const calibrationColumns: readonly ColumnDef<CalibrationRecord>[] = [
    {
      key: 'type',
      header: 'Type',
      cell: (c) => <Badge variant="outline">{c.type}</Badge>,
      width: '110px',
    },
    {
      key: 'performedAt',
      header: 'Performed at',
      cell: (c) => format(c.performedAt, 'yyyy-MM-dd HH:mm'),
      width: '160px',
    },
    {
      key: 'performedBy',
      header: 'Performed by',
      cell: (c) => c.performedBy,
    },
    {
      key: 'result',
      header: 'Result',
      cell: (c) => (
        <Badge variant={c.result === 'Pass' ? 'default' : 'destructive'}>{c.result}</Badge>
      ),
      width: '100px',
    },
    {
      key: 'nextDue',
      header: 'Next due',
      cell: (c) => format(c.nextDueAt, 'yyyy-MM-dd'),
      width: '120px',
    },
    {
      key: 'certificate',
      header: 'Certificate',
      cell: (c) => (c.certificateNumber ? (
        <span className="font-mono text-xs">{c.certificateNumber}</span>
      ) : '—'),
      width: '160px',
    },
    {
      key: 'notes',
      header: 'Notes',
      cell: (c) => c.notes ?? '—',
    },
    {
      key: 'actions',
      header: '',
      cell: (c) => (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCalibrationToEdit(c)}
          aria-label="Edit calibration"
        >
          <Edit2 className="size-4" />
        </Button>
      ),
      width: '60px',
    },
  ]

  if (device.isError) return <ErrorState onRetry={() => void device.refetch()} />
  if (device.isLoading || !device.data) return <LoadingState />
  const d = device.data

  const handleRotate = async () => {
    const result = await rotateMutation.mutateAsync(d.id)
    setShownSecret(result.secret)
  }

  return (
    <>
      <PageHeader
        title={`${d.model} — ${d.serialNumber}`}
        description={`${d.type} device${d.installationName ? ` at ${d.installationName}` : ''}`}
        actions={
          <>
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Edit2 className="mr-2 size-4" /> Edit
            </Button>
            <Button
              variant="outline"
              onClick={handleRotate}
              disabled={rotateMutation.isPending}
            >
              <KeyRound className="mr-2 size-4" /> Rotate secret
            </Button>
            <Button variant="destructive" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="mr-2 size-4" /> Delete
            </Button>
          </>
        }
      />

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="capabilities">Capabilities ({caps.data?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="calibrations">Calibrations ({cals.data?.length ?? 0})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Device</CardTitle>
                <CardDescription>Hardware and operational metadata.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Model</span>
                  <span>{d.model}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Serial number</span>
                  <span className="font-mono">{d.serialNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <Badge variant="outline">{d.type}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge variant={statusVariant(d.status)}>{d.status}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Installed at</span>
                  <span>{d.installedAt ? format(d.installedAt, 'yyyy-MM-dd HH:mm') : '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Created</span>
                  <span>{format(d.createdAt, 'yyyy-MM-dd HH:mm')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Updated</span>
                  <span>{d.updatedAt ? format(d.updatedAt, 'yyyy-MM-dd HH:mm') : '—'}</span>
                </div>
                {d.notes ? (
                  <div className="pt-2 border-t">
                    <span className="text-muted-foreground block mb-1">Notes</span>
                    <p className="text-foreground whitespace-pre-wrap">{d.notes}</p>
                  </div>
                ) : null}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Context</CardTitle>
                <CardDescription>Where this device monitors.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Installation</span>
                  <Link
                    to={`/installations/${d.installationId}`}
                    className="text-primary hover:underline text-right"
                  >
                    {d.installationName ?? d.installationId}
                  </Link>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Emission source</span>
                  {d.emissionSourceId ? (
                    <Link
                      to={`/emission-sources/${d.emissionSourceId}`}
                      className="text-primary hover:underline font-mono"
                    >
                      {d.emissionSourceCode ?? d.emissionSourceId}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">None (installation-level)</span>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="capabilities" className="mt-4 space-y-3">
          <div className="flex justify-end">
            <Button onClick={() => setAddCapabilityOpen(true)}>
              <Plus className="mr-2 size-4" /> Add capability
            </Button>
          </div>
          <DataTable
            columns={capabilityColumns}
            rows={caps.data}
            isLoading={caps.isLoading}
            rowKey={(c) => c.id}
            emptyTitle="No capabilities"
            emptyDescription="Declare the pollutants this device can measure."
          />
        </TabsContent>

        <TabsContent value="calibrations" className="mt-4 space-y-3">
          <div className="flex justify-end">
            <Button onClick={() => setAddCalibrationOpen(true)}>
              <Plus className="mr-2 size-4" /> Add calibration
            </Button>
          </div>
          <DataTable
            columns={calibrationColumns}
            rows={cals.data}
            isLoading={cals.isLoading}
            rowKey={(c) => c.id}
            emptyTitle="No calibrations"
            emptyDescription="Record the first calibration for this device."
          />
        </TabsContent>
      </Tabs>

      <MonitoringDeviceFormDialog open={editOpen} onOpenChange={setEditOpen} initial={d} />

      <CalibrationRecordFormDialog
        open={addCalibrationOpen}
        onOpenChange={setAddCalibrationOpen}
        deviceId={deviceId}
      />

      <CalibrationRecordFormDialog
        open={calibrationToEdit !== null}
        onOpenChange={(o) => !o && setCalibrationToEdit(null)}
        deviceId={deviceId}
        initial={calibrationToEdit ?? undefined}
      />

      <DevicePollutantCapabilityFormDialog
        open={addCapabilityOpen}
        onOpenChange={setAddCapabilityOpen}
        deviceId={deviceId}
      />

      <DevicePollutantCapabilityFormDialog
        open={capabilityToEdit !== null}
        onOpenChange={(o) => !o && setCapabilityToEdit(null)}
        deviceId={deviceId}
        initial={capabilityToEdit ?? undefined}
      />

      <ConfirmDialog
        open={capabilityToDelete !== null}
        onOpenChange={(o) => !o && setCapabilityToDelete(null)}
        title={`Remove capability for ${capabilityToDelete?.pollutant?.code ?? 'this pollutant'}?`}
        description="The device will no longer accept measurements for this pollutant. Existing measurements are not affected."
        variant="destructive"
        confirmLabel="Remove"
        onConfirm={() => {
          if (capabilityToDelete) {
            deleteCapabilityMutation.mutate({ id: capabilityToDelete.id, deviceId })
          }
          setCapabilityToDelete(null)
        }}
      />

      <RotateSecretDialog
        open={shownSecret !== null}
        onOpenChange={(o) => !o && setShownSecret(null)}
        secret={shownSecret}
      />

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete device ${d.serialNumber}?`}
        description="Devices with any recorded measurements cannot be deleted — decommission them instead."
        variant="destructive"
        confirmLabel="Delete"
        onConfirm={() => {
          deleteMutation.mutate(d.id, {
            onSuccess: () => navigate('/devices'),
          })
          setConfirmDelete(false)
        }}
      />
    </>
  )
}
