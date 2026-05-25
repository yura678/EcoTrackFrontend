import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { KeyRound, LockKeyholeOpen, LogOut, MailWarning, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { UserSummary } from '@domain/admin'
import { useAuthStatus, useIsSuperAdmin } from '@stores/session.store'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/feedback/ConfirmDialog'
import { InviteUserDialog } from '../components/InviteUserDialog'
import { ChangeUserRoleDialog } from '../components/ChangeUserRoleDialog'
import { useUnlockUser } from '../hooks/useUnlockUser'
import { useRemoveMembership } from '../hooks/useRemoveMembership'
import { useRestoreMembership } from '../hooks/useRestoreMembership'
import { useForcePasswordReset } from '../hooks/useForcePasswordReset'
import { useRevokeUserSessions } from '../hooks/useRevokeUserSessions'

export default function UsersPage() {
  const status = useAuthStatus()
  const isSuper = useIsSuperAdmin()
  const list = useUseCase((c) =>
    isSuper ? c.usersRepository.listAllUsers : c.usersRepository.listEnterpriseUsers,
  )

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['users', 'list', isSuper ? 'all' : 'enterprise'],
    queryFn: async () => R.getOrThrow(await list()),
    // Same guard as RolesPage — wait until session is hydrated so the queryKey doesn't
    // flip from 'enterprise' to 'all' mid-flight.
    enabled: status === 'authenticated',
  })

  const unlockMutation = useUnlockUser()
  const removeMutation = useRemoveMembership()
  const restoreMutation = useRestoreMembership()
  const resetMutation = useForcePasswordReset()
  const revokeMutation = useRevokeUserSessions()

  const [inviteOpen, setInviteOpen] = useState(false)
  const [roleUser, setRoleUser] = useState<UserSummary | null>(null)
  const [toUnlock, setToUnlock] = useState<UserSummary | null>(null)
  const [toRemove, setToRemove] = useState<UserSummary | null>(null)
  const [toRestore, setToRestore] = useState<UserSummary | null>(null)
  const [toReset, setToReset] = useState<UserSummary | null>(null)
  const [toRevoke, setToRevoke] = useState<UserSummary | null>(null)

  const columns: readonly ColumnDef<UserSummary>[] = [
    { key: 'email', header: 'Email', cell: (u) => u.email },
    {
      key: 'name',
      header: 'Name',
      cell: (u) => {
        const composed = [u.name, u.familyName].filter(Boolean).join(' ').trim()
        return composed || u.userName || '—'
      },
    },
    ...(isSuper
      ? ([
          {
            key: 'enterprise',
            header: 'Enterprise',
            cell: (u: UserSummary) =>
              u.enterpriseName ?? <span className="text-muted-foreground">—</span>,
            width: '180px',
          },
        ] as const)
      : ([] as const)),
    {
      key: 'role',
      header: 'Role',
      cell: (u) => (u.role ? <Badge>{u.role}</Badge> : <span className="text-muted-foreground">—</span>),
      width: '140px',
    },
    {
      key: 'active',
      header: 'Active',
      cell: (u) => <Badge variant={u.isActive ? 'default' : 'destructive'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>,
      width: '110px',
    },
    {
      key: 'locked',
      header: 'Locked',
      cell: (u) =>
        u.isLocked ? <Badge variant="destructive">Locked</Badge> : <span className="text-muted-foreground">—</span>,
      width: '100px',
    },
    {
      key: 'lastLogin',
      header: 'Last login',
      cell: (u) => (u.lastLoginAt ? format(u.lastLoginAt, 'yyyy-MM-dd HH:mm') : '—'),
      width: '160px',
    },
    {
      key: 'actions',
      header: '',
      cell: (u) =>
        // Inactive rows expose only Restore — the rest (change role / revoke sessions /
        // remove / reset password) either fail server-side or make no sense for a user who
        // is not currently a member.
        u.isActive ? (
          <div className="flex gap-1 justify-end">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setRoleUser(u)}
              aria-label="Change role"
              title="Change role"
            >
              <KeyRound className="size-4" />
            </Button>
            {u.isLocked ? (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setToUnlock(u)}
                aria-label="Unlock account"
                title="Unlock account"
              >
                <LockKeyholeOpen className="size-4 text-emerald-600" />
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setToReset(u)}
              aria-label="Send password reset"
              title="Send password reset"
            >
              <MailWarning className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setToRevoke(u)}
              aria-label="Revoke sessions"
              title="Revoke sessions"
            >
              <LogOut className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setToRemove(u)}
              aria-label="Remove from enterprise"
              title="Remove from enterprise"
            >
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        ) : (
          <div className="flex gap-1 justify-end">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setToRestore(u)}
              aria-label="Restore membership"
              title="Restore membership"
            >
              <RotateCcw className="size-4 text-emerald-600" />
            </Button>
          </div>
        ),
      width: '220px',
    },
  ]

  return (
    <>
      <PageHeader
        title="Users"
        description={isSuper ? 'All users across every enterprise' : 'Users in your enterprise'}
        actions={
          isSuper ? null : (
            <Button onClick={() => setInviteOpen(true)}>
              <Plus className="mr-2 size-4" /> Invite
            </Button>
          )
        }
      />

      <DataTable
        columns={columns}
        rows={data}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        rowKey={(u) => u.id}
        emptyTitle="No users"
        emptyDescription="Invite the first user to your enterprise."
      />

      <InviteUserDialog open={inviteOpen} onOpenChange={setInviteOpen} />

      <ChangeUserRoleDialog
        open={roleUser !== null}
        onOpenChange={(o) => !o && setRoleUser(null)}
        user={roleUser}
      />

      <ConfirmDialog
        open={toUnlock !== null}
        onOpenChange={(o) => !o && setToUnlock(null)}
        title={`Unlock ${toUnlock?.email}?`}
        description="Clears the account lockout and resets failed login attempts."
        confirmLabel="Unlock"
        onConfirm={() => {
          if (toUnlock) unlockMutation.mutate(toUnlock.id)
          setToUnlock(null)
        }}
      />

      <ConfirmDialog
        open={toReset !== null}
        onOpenChange={(o) => !o && setToReset(null)}
        title={`Send password reset link to ${toReset?.email}?`}
        description="An email with a one-time link will be sent. The user must complete the reset themselves."
        confirmLabel="Send reset link"
        onConfirm={() => {
          if (toReset) resetMutation.mutate(toReset.id)
          setToReset(null)
        }}
      />

      <ConfirmDialog
        open={toRevoke !== null}
        onOpenChange={(o) => !o && setToRevoke(null)}
        title={`Revoke all sessions for ${toRevoke?.email}?`}
        description="Logs the user out of every device in this enterprise. They will need to sign in again."
        variant="destructive"
        confirmLabel="Revoke sessions"
        onConfirm={() => {
          if (toRevoke) {
            // SuperAdmin's row is one membership-per-enterprise; pass the row's enterpriseId
            // so the handler knows which tenant's sessions to kill. Admin path doesn't need
            // it — backend derives the tenant from the JWT.
            revokeMutation.mutate({
              userId: toRevoke.id,
              enterpriseId: toRevoke.enterpriseId ?? undefined,
            })
          }
          setToRevoke(null)
        }}
      />

      <ConfirmDialog
        open={toRemove !== null}
        onOpenChange={(o) => !o && setToRemove(null)}
        title={`Remove ${toRemove?.email} from enterprise?`}
        description="The user loses access to this enterprise. Their account is not deleted, and they can be invited again later."
        variant="destructive"
        confirmLabel="Remove"
        onConfirm={() => {
          if (toRemove) {
            removeMutation.mutate({
              userId: toRemove.id,
              enterpriseId: toRemove.enterpriseId ?? undefined,
            })
          }
          setToRemove(null)
        }}
      />

      <ConfirmDialog
        open={toRestore !== null}
        onOpenChange={(o) => !o && setToRestore(null)}
        title={`Restore ${toRestore?.email} to enterprise?`}
        description="Re-activates the user's membership with their previous role. They can sign in immediately."
        confirmLabel="Restore"
        onConfirm={() => {
          if (toRestore) {
            restoreMutation.mutate({
              userId: toRestore.id,
              enterpriseId: toRestore.enterpriseId ?? undefined,
            })
          }
          setToRestore(null)
        }}
      />
    </>
  )
}
