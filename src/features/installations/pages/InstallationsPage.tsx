import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { format } from 'date-fns'
import { Plus } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import {
  INSTALLATION_STATUS_LABELS,
  type Installation,
  type InstallationStatus,
} from '@domain/enterprise'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/shared/ui/tooltip'
import { EmptyState } from '@/shared/feedback/EmptyState'
import { SitePicker } from '../components/SitePicker'
import { InstallationFormDialog } from '../components/InstallationFormDialog'

const statusVariant = (s: InstallationStatus): 'default' | 'secondary' | 'destructive' | 'outline' => {
  if (s === 'Operating') return 'default'
  if (s === 'TemporarilyShutDown') return 'secondary'
  if (s === 'Decommissioned') return 'destructive'
  return 'outline'
}

const columns: readonly ColumnDef<Installation>[] = [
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
    cell: (i) => {
      const code = i.iedCategory?.code ?? '—'
      const desc = i.iedCategory?.description
      if (!desc) return <span className="font-mono text-xs">{code}</span>
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="font-mono text-xs cursor-help">{code}</span>
          </TooltipTrigger>
          <TooltipContent side="right" className="max-w-md">
            {desc}
          </TooltipContent>
        </Tooltip>
      )
    },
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

export default function InstallationsPage() {
  const [params, setParams] = useSearchParams()
  const siteId = params.get('siteId') ?? ''
  const fetch = useUseCase((c) => c.installationRepository.listForSite)
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['installations', 'forSite', siteId],
    queryFn: async () => R.getOrThrow(await fetch(Id<'Site'>(siteId))),
    enabled: siteId !== '',
    staleTime: 60_000,
  })

  const [createOpen, setCreateOpen] = useState(false)

  return (
    <>
      <PageHeader
        title="Installations"
        description="Production installations within a site"
        actions={
          <Button onClick={() => setCreateOpen(true)} disabled={!siteId}>
            <Plus className="mr-2 size-4" /> New installation
          </Button>
        }
      />
      <SitePicker value={siteId} onChange={(v) => setParams({ siteId: v })} />
      {!siteId ? (
        <EmptyState title="Choose a site" description="Pick a site to list its installations." />
      ) : (
        <TooltipProvider delayDuration={150}>
          <DataTable
            columns={columns}
            rows={data}
            isLoading={isLoading}
            isError={isError}
            onRetry={() => void refetch()}
            rowKey={(i) => i.id}
          />
        </TooltipProvider>
      )}

      {siteId ? (
        <InstallationFormDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          siteId={Id<'Site'>(siteId)}
        />
      ) : null}
    </>
  )
}
