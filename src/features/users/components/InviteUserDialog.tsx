import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { Id } from '@domain/shared'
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
import { Input } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { useInviteUser } from '../hooks/useInviteUser'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

const schema = z.object({
  email: z.string().email('Enter a valid email').max(256, 'Max 256 characters'),
  roleId: z.string().uuid('Select a role'),
})

type Values = z.infer<typeof schema>

export const InviteUserDialog = ({ open, onOpenChange }: Props) => {
  const fetchRoles = useUseCase((c) => c.rolesRepository.listEnterprise)
  const inviteMutation = useInviteUser()

  const roles = useQuery({
    queryKey: ['roles', 'list', 'enterprise'],
    queryFn: async () => R.getOrThrow(await fetchRoles()),
    enabled: open,
    staleTime: 60_000,
  })

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', roleId: '' },
  })

  useEffect(() => {
    if (!open) return
    form.reset({ email: '', roleId: '' })
  }, [open, form])

  const handle = form.handleSubmit(async (v) => {
    try {
      await inviteMutation.mutateAsync({
        email: v.email.trim(),
        roleId: v.roleId as Id<'Role'>,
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
          <DialogTitle>Invite user</DialogTitle>
          <DialogDescription>
            Send an invitation email. If the user already has an EcoTrack account, they'll be
            added to this enterprise without re-registration; otherwise they'll register from
            the invitation link.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={handle} className="space-y-3">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email *</FormLabel>
                  <FormControl>
                    <Input type="email" maxLength={256} placeholder="user@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
                  {roles.data && roles.data.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No roles defined yet. Create roles in Admin → Roles first.
                    </p>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={inviteMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={inviteMutation.isPending}>
                Send invitation
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
