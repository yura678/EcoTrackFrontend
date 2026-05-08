import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Edit2 } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import {
  INSTALLATION_STATUSES,
  INSTALLATION_STATUS_LABELS,
  type InstallationStatus,
} from '@domain/enterprise'
import { Button } from '@/shared/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { PageHeader } from '@/shared/layout/PageHeader'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { LoadingState } from '@/shared/feedback/LoadingState'
import { ErrorState } from '@/shared/feedback/ErrorState'
import { ConfirmDialog } from '@/shared/feedback/ConfirmDialog'
import { InstallationOverviewTab } from '../components/InstallationOverviewTab'
import { InstallationEmissionSourcesTab } from '../components/InstallationEmissionSourcesTab'
import { InstallationDevicesTab } from '../components/InstallationDevicesTab'
import { InstallationPermitsTab } from '../components/InstallationPermitsTab'
import { InstallationComplianceTab } from '../components/InstallationComplianceTab'
import { InstallationFormDialog } from '../components/InstallationFormDialog'
import { useChangeInstallationStatus } from '../hooks/useChangeInstallationStatus'

export default function InstallationDetailsPage() {
  const { id = '' } = useParams()
  const installationId = Id<'Installation'>(id)

  const fetchInstallation = useUseCase((c) => c.installationRepository.getById)
  const fetchSite = useUseCase((c) => c.siteRepository.getById)
  const installation = useQuery({
    queryKey: ['installations', 'detail', installationId],
    queryFn: async () => R.getOrThrow(await fetchInstallation(installationId)),
    enabled: !!id,
  })
  const site = useQuery({
    queryKey: ['sites', 'detail', installation.data?.siteId ?? ''],
    queryFn: async () => R.getOrThrow(await fetchSite(installation.data!.siteId)),
    enabled: installation.data !== undefined,
    staleTime: 60_000,
  })

  const changeStatus = useChangeInstallationStatus()
  const [editOpen, setEditOpen] = useState(false)
  const [pendingDecommission, setPendingDecommission] = useState<InstallationStatus | null>(null)

  if (installation.isError) return <ErrorState onRetry={() => void installation.refetch()} />
  if (installation.isLoading || !installation.data) return <LoadingState />
  const inst = installation.data

  const onStatusSelect = (next: string) => {
    const nextStatus = next as InstallationStatus
    if (nextStatus === inst.status) return
    if (nextStatus === 'Decommissioned') {
      // Confirm before terminal transition — backend allows it but it's irreversible operationally.
      setPendingDecommission(nextStatus)
      return
    }
    changeStatus.mutate({ id: inst.id, status: nextStatus })
  }

  return (
    <>
      <PageHeader
        title={inst.name}
        description={
          site.data ? (
            <>
              Site:{' '}
              <Link to={`/sites/${site.data.id}`} className="text-primary hover:underline">
                {site.data.name}
              </Link>
            </>
          ) : (
            'Loading site…'
          )
        }
        actions={
          <>
            <Select value={inst.status} onValueChange={onStatusSelect}>
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INSTALLATION_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {INSTALLATION_STATUS_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Edit2 className="mr-2 size-4" /> Edit
            </Button>
          </>
        }
      />

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="emission-sources">Emission sources</TabsTrigger>
          <TabsTrigger value="devices">Devices</TabsTrigger>
          <TabsTrigger value="permits">Permits</TabsTrigger>
          <TabsTrigger value="compliance">Compliance</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <InstallationOverviewTab installation={inst} />
        </TabsContent>
        <TabsContent value="emission-sources" className="mt-4">
          <InstallationEmissionSourcesTab installationId={installationId} />
        </TabsContent>
        <TabsContent value="devices" className="mt-4">
          <InstallationDevicesTab installationId={installationId} />
        </TabsContent>
        <TabsContent value="permits" className="mt-4">
          <InstallationPermitsTab installationId={installationId} />
        </TabsContent>
        <TabsContent value="compliance" className="mt-4">
          <InstallationComplianceTab installationId={installationId} />
        </TabsContent>
      </Tabs>

      <InstallationFormDialog open={editOpen} onOpenChange={setEditOpen} initial={inst} />

      <ConfirmDialog
        open={pendingDecommission !== null}
        onOpenChange={(o) => !o && setPendingDecommission(null)}
        title="Decommission this installation?"
        description="Decommissioning is operationally terminal — emission sources stop being measured for compliance. You can still revert via status change, but cleanup actions (sources, devices) may have run."
        variant="destructive"
        confirmLabel="Decommission"
        onConfirm={() => {
          if (pendingDecommission) {
            changeStatus.mutate({ id: inst.id, status: pendingDecommission })
          }
          setPendingDecommission(null)
        }}
      />
    </>
  )
}
