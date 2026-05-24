import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Edit2, Plus, Trash2 } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { COMPLIANCE_EVENT_TYPE_LABELS } from '@domain/compliance'
import type { NotificationSubscription } from '@domain/notification'
import { subscriptionTarget } from '@domain/notification'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { ConfirmDialog } from '@/shared/feedback/ConfirmDialog'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Switch } from '@/shared/ui/switch'
import { SubscriptionFormDialog } from '../components/SubscriptionFormDialog'
import { useUpdateNotificationSubscription } from '../hooks/useUpdateNotificationSubscription'
import { useDeleteNotificationSubscription } from '../hooks/useDeleteNotificationSubscription'

export default function SubscriptionsPage() {
  const list = useUseCase((c) => c.notificationSubscriptionRepository.listMine)
  const updateMutation = useUpdateNotificationSubscription()
  const deleteMutation = useDeleteNotificationSubscription()

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', 'mine'],
    queryFn: async () => R.getOrThrow(await list()),
  })

  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<NotificationSubscription | null>(null)
  const [toDelete, setToDelete] = useState<NotificationSubscription | null>(null)

  // Toggle reuses the full Update contract, sending all current values plus the new IsEnabled.
  // We deliberately omit webhookSecret so the stored secret is preserved.
  const toggle = (sub: NotificationSubscription, enabled: boolean) =>
    updateMutation.mutate({
      id: sub.id,
      input: {
        email: sub.channel === 'Email' ? sub.email ?? undefined : undefined,
        webhookUrl: sub.channel === 'Webhook' ? sub.webhookUrl ?? undefined : undefined,
        eventTypes: sub.eventTypes,
        emissionSourceIds: sub.emissionSourceIds,
        isEnabled: enabled,
      },
    })

  const columns: readonly ColumnDef<NotificationSubscription>[] = [
    {
      key: 'channel',
      header: 'Channel',
      cell: (s) => (
        <Badge variant={s.channel === 'Email' ? 'default' : 'secondary'}>{s.channel}</Badge>
      ),
      width: '120px',
    },
    {
      key: 'target',
      header: 'Target',
      cell: (s) => <span className="break-all">{subscriptionTarget(s)}</span>,
    },
    {
      key: 'eventTypes',
      header: 'Events',
      cell: (s) =>
        s.eventTypes.length === 0
          ? 'All'
          : s.eventTypes.map((t) => COMPLIANCE_EVENT_TYPE_LABELS[t]).join(', '),
    },
    {
      key: 'sources',
      header: 'Sources',
      cell: (s) => (s.emissionSourceIds.length === 0 ? 'All' : `${s.emissionSourceIds.length}`),
      width: '100px',
    },
    {
      key: 'created',
      header: 'Created',
      cell: (s) => format(s.createdAt, 'yyyy-MM-dd'),
      width: '120px',
    },
    {
      key: 'enabled',
      header: 'Enabled',
      cell: (s) => (
        <Switch checked={s.isEnabled} onCheckedChange={(v) => toggle(s, v)} />
      ),
      width: '90px',
    },
    {
      key: 'actions',
      header: '',
      cell: (s) => (
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setEditing(s)}
            aria-label="Edit subscription"
          >
            <Edit2 className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setToDelete(s)}
            aria-label="Delete subscription"
          >
            <Trash2 className="size-4 text-destructive" />
          </Button>
        </div>
      ),
      width: '90px',
    },
  ]

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Your alerting subscriptions for compliance events"
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 size-4" /> New subscription
          </Button>
        }
      />
      <DataTable columns={columns} rows={data} isLoading={isLoading} rowKey={(s) => s.id} />

      <SubscriptionFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      <SubscriptionFormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        initial={editing ?? undefined}
      />

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete subscription?"
        description="You will stop receiving alerts for this subscription."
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
