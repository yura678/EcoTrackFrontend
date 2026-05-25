import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { KeyRound, Plus, Trash2 } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { useAuthStatus, useIsSuperAdmin } from '@stores/session.store'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { ConfirmDialog } from '@/shared/feedback/ConfirmDialog'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import type { RoleSummary } from '@application/roles/ports/RolesRepository'
import { useCreateRole } from '../hooks/useCreateRole'
import { useDeleteRole } from '../hooks/useDeleteRole'
import { RolePermissionsDialog } from '../components/RolePermissionsDialog'

export default function RolesPage() {
  const status = useAuthStatus()
  const isSuper = useIsSuperAdmin()
  const list = useUseCase((c) => (isSuper ? c.rolesRepository.listAll : c.rolesRepository.listEnterprise))

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['roles', 'list', isSuper ? 'all' : 'enterprise'],
    queryFn: async () => R.getOrThrow(await list()),
    // See UsersPage — gate the query until the session is hydrated so the queryKey doesn't
    // flip from 'enterprise' to 'all' mid-flight.
    enabled: status === 'authenticated',
  })

  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [toDelete, setToDelete] = useState<RoleSummary | null>(null)
  const [permissionsRole, setPermissionsRole] = useState<RoleSummary | null>(null)

  const createMutation = useCreateRole()
  const deleteMutation = useDeleteRole()

  const columns: readonly ColumnDef<RoleSummary>[] = [
    { key: 'name', header: 'Name', cell: (r) => r.name },
    {
      key: 'enterprise',
      header: 'Enterprise',
      cell: (r) =>
        r.enterpriseName ?? <span className="text-muted-foreground">System</span>,
      width: '180px',
    },
    {
      key: 'system',
      header: 'Built-in',
      cell: (r) => (r.isSystem ? <Badge>Built-in</Badge> : '—'),
      width: '120px',
    },
    {
      key: 'actions',
      header: '',
      cell: (r) => (
        <div className="flex gap-1 justify-end">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setPermissionsRole(r)}
            aria-label="Edit permissions"
            title={r.isSystem ? 'View built-in permissions' : 'Edit permissions'}
          >
            <KeyRound className="size-4" />
          </Button>
          {!r.isSystem ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setToDelete(r)}
              aria-label="Delete role"
            >
              <Trash2 className="size-4 text-destructive" />
            </Button>
          ) : null}
        </div>
      ),
      width: '110px',
    },
  ]

  return (
    <>
      <PageHeader
        title="Roles"
        description={
          isSuper
            ? 'All roles across every enterprise'
            : 'Role definitions and dynamic permission assignments'
        }
        actions={
          isSuper ? null : (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 size-4" /> New role
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create role</DialogTitle>
                </DialogHeader>
                <div className="space-y-1">
                  <Label>Name</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    disabled={!name || createMutation.isPending}
                    onClick={() =>
                      createMutation.mutate(name, {
                        onSuccess: () => {
                          setOpen(false)
                          setName('')
                        },
                      })
                    }
                  >
                    Create
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )
        }
      />
      <DataTable
        columns={columns}
        rows={data}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        rowKey={(r) => r.id}
      />
      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={`Delete role ${toDelete?.name}?`}
        description="This action cannot be undone. Users with this role will lose its permissions."
        variant="destructive"
        confirmLabel="Delete"
        onConfirm={() =>
          toDelete && deleteMutation.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })
        }
      />
      <RolePermissionsDialog
        open={permissionsRole !== null}
        onOpenChange={(o) => !o && setPermissionsRole(null)}
        role={permissionsRole}
      />
    </>
  )
}
