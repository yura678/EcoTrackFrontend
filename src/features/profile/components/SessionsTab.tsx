import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { LogOut, Trash2 } from 'lucide-react'
import { useUseCase, container } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { Id } from '@domain/shared'
import type { SessionInfo } from '@domain/auth'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { ConfirmDialog } from '@/shared/feedback/ConfirmDialog'
import { useRevokeSession } from '../hooks/useRevokeSession'
import { useRevokeAllSessions } from '../hooks/useRevokeAllSessions'

export const SessionsTab = () => {
  const fetch = useUseCase((c) => c.profileRepository.getMySessions)
  const { data, isLoading } = useQuery({
    queryKey: ['profile', 'sessions'],
    queryFn: async () => R.getOrThrow(await fetch()),
  })

  const revokeMutation = useRevokeSession()
  const revokeAllMutation = useRevokeAllSessions()

  const [toRevoke, setToRevoke] = useState<SessionInfo | null>(null)
  const [confirmAll, setConfirmAll] = useState(false)

  const currentRefreshToken = container.tokenStorage.getRefreshToken()

  const columns: readonly ColumnDef<SessionInfo>[] = [
    {
      key: 'enterprise',
      header: 'Enterprise',
      cell: (s) => (
        <div className="flex items-center gap-2">
          <span>{s.enterpriseName ?? '—'}</span>
          {s.id === currentRefreshToken ? <Badge variant="secondary">This device</Badge> : null}
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      cell: (s) => format(s.createdAt, 'yyyy-MM-dd HH:mm'),
      width: '180px',
    },
    {
      key: 'expiresAt',
      header: 'Expires',
      cell: (s) => format(s.expiresAt, 'yyyy-MM-dd HH:mm'),
      width: '180px',
    },
    {
      key: 'actions',
      header: '',
      cell: (s) => (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setToRevoke(s)}
          aria-label="Revoke session"
        >
          <Trash2 className="size-4 text-destructive" />
        </Button>
      ),
      width: '60px',
    },
  ]

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between">
        <div>
          <CardTitle>Active sessions</CardTitle>
          <CardDescription>
            Each row is an active refresh token. Revoking a session signs out that device on its next API call.
          </CardDescription>
        </div>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => setConfirmAll(true)}
          disabled={revokeAllMutation.isPending || !data || data.length === 0}
        >
          <LogOut className="mr-2 size-4" /> Sign out everywhere
        </Button>
      </CardHeader>
      <CardContent>
        <DataTable
          columns={columns}
          rows={data}
          isLoading={isLoading}
          rowKey={(s) => s.id}
          emptyTitle="No active sessions"
          emptyDescription="You don't have any other active sessions."
        />
      </CardContent>

      <ConfirmDialog
        open={toRevoke !== null}
        onOpenChange={(open) => !open && setToRevoke(null)}
        title="Revoke this session?"
        description="The device using this session will need to sign in again."
        variant="destructive"
        confirmLabel="Revoke"
        onConfirm={() => {
          if (toRevoke) {
            revokeMutation.mutate(toRevoke.id as Id<'Session'>)
            setToRevoke(null)
          }
        }}
      />

      <ConfirmDialog
        open={confirmAll}
        onOpenChange={setConfirmAll}
        title="Sign out from all devices?"
        description="This will end every session including the one you're using now. You'll be redirected to the login page."
        variant="destructive"
        confirmLabel="Sign out everywhere"
        onConfirm={() => {
          revokeAllMutation.mutate()
          setConfirmAll(false)
        }}
      />
    </Card>
  )
}
