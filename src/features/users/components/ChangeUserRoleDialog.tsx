import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { Id } from '@domain/shared'
import type { UserSummary } from '@domain/admin'
import { useIsSuperAdmin } from '@stores/session.store'
import { mapServerErrorsToForm } from '@/shared/forms/server-errors'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/shared/ui/form'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { useChangeUserRole } from '../hooks/useChangeUserRole'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly user: UserSummary | null
}

const schema = z.object({
  roleId: z.string().uuid('Select a role'),
})

type Values = z.infer<typeof schema>

export const ChangeUserRoleDialog = ({ open, onOpenChange, user }: Props) => {
  const isSuperAdmin = useIsSuperAdmin()
  const fetchEnterpriseRoles = useUseCase((c) => c.rolesRepository.listEnterprise)
  const fetchAllRoles = useUseCase((c) => c.rolesRepository.listAll)
  const changeMutation = useChangeUserRole()

  const targetEnterpriseId = user?.enterpriseId ?? null
  const roles = useQuery({
    queryKey: isSuperAdmin
      ? ['roles', 'list', 'all-for-enterprise', targetEnterpriseId ?? '∅']
      : ['roles', 'list', 'enterprise'],
    queryFn: async () => {
      const all = isSuperAdmin
        ? R.getOrThrow(await fetchAllRoles())
        : R.getOrThrow(await fetchEnterpriseRoles())
      if (!isSuperAdmin || targetEnterpriseId === null) return all
      return all.filter((r) => r.enterpriseId === targetEnterpriseId)
    },
    enabled: open && (!isSuperAdmin || targetEnterpriseId !== null),
    staleTime: 60_000,
  })

  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { roleId: '' } })

  useEffect(() => {
    if (!open) return
    form.reset({ roleId: user?.roleId ?? '' })
  }, [open, user, form])

  const currentRoleId = form.watch('roleId')

  const handle = form.handleSubmit(async (v) => {
    if (!user) return
    try {
      await changeMutation.mutateAsync({
        userId: user.id,
        roleId: v.roleId as Id<'Role'>,
        enterpriseId: user.enterpriseId ?? undefined,
      })
      onOpenChange(false)
    } catch (e) {
      mapServerErrorsToForm(e, form)
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change role</DialogTitle>
          <DialogDescription>
            Change the role of {user?.email ?? 'this user'} in the current enterprise.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={handle} className="space-y-3">
            <FormField
              control={form.control}
              name="roleId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role *</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={roles.isLoading ? 'Loading…' : 'Choose…'} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(roles.data ?? []).map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={changeMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  changeMutation.isPending || user === null || currentRoleId === user?.roleId
                }
              >
                Save
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
