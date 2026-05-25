import { useEffect, useMemo } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { ShieldAlert } from 'lucide-react'
import { z } from 'zod'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { RoleSummary } from '@application/roles/ports/RolesRepository'
import { labelForPermission, type AuthorizableRoute } from '@domain/auth'
import { mapServerErrorsToForm } from '@/shared/forms/server-errors'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import { Form } from '@/shared/ui/form'
import { Label } from '@/shared/ui/label'
import { useUpdateRolePermissions } from '../hooks/useUpdateRolePermissions'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly role: RoleSummary | null
}

const schema = z.object({ permissions: z.array(z.string()) })
type Values = z.infer<typeof schema>

export const RolePermissionsDialog = ({ open, onOpenChange, role }: Props) => {
  const fetchPermissions = useUseCase((c) => c.rolesRepository.getPermissions)
  const fetchRoutes = useUseCase((c) => c.rolesRepository.getAuthorizableRoutes)
  const updateMutation = useUpdateRolePermissions()

  const current = useQuery({
    queryKey: ['roles', 'permissions', role?.id],
    queryFn: async () => R.getOrThrow(await fetchPermissions(role!.id)),
    enabled: open && role !== null,
    staleTime: 30_000,
  })
  const routes = useQuery({
    queryKey: ['roles', 'authorizable-routes'],
    queryFn: async () => R.getOrThrow(await fetchRoutes()),
    enabled: open,
    staleTime: 5 * 60_000,
  })

  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { permissions: [] } })

  useEffect(() => {
    if (!open) return
    form.reset({ permissions: current.data ? [...current.data] : [] })
  }, [open, current.data, form])

  const grouped = useMemo(() => {
    const buckets = new Map<string, AuthorizableRoute[]>()
    for (const r of routes.data ?? []) {
      const key = r.areaName || 'General'
      const list = buckets.get(key) ?? []
      list.push(r)
      buckets.set(key, list)
    }
    return Array.from(buckets.entries()).sort(([a], [b]) => a.localeCompare(b))
  }, [routes.data])

  const submitting = updateMutation.isPending
  const isSystem = role?.isSystem ?? false
  const formDisabled = submitting || isSystem || current.isLoading || routes.isLoading || role === null

  const handle = form.handleSubmit(async (v) => {
    if (!role) return
    try {
      await updateMutation.mutateAsync({ roleId: role.id, permissions: v.permissions })
      onOpenChange(false)
    } catch (e) {
      mapServerErrorsToForm(e, form)
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Permissions for {role?.name ?? 'role'}</DialogTitle>
          <DialogDescription>
            Toggle which application areas this role can access. Permissions take effect for any user
            currently signed in with this role on their next request.
          </DialogDescription>
        </DialogHeader>

        {isSystem ? (
          <Alert variant="destructive">
            <ShieldAlert className="size-4" />
            <AlertTitle>Built-in role</AlertTitle>
            <AlertDescription>
              System roles are managed by the platform and cannot be edited here.
            </AlertDescription>
          </Alert>
        ) : null}

        <Form {...form}>
          <form onSubmit={handle} className="space-y-4">
            <Controller
              control={form.control}
              name="permissions"
              render={({ field }) => {
                const set = new Set(field.value)
                const toggle = (claim: string) => {
                  const next = new Set(set)
                  if (next.has(claim)) next.delete(claim)
                  else next.add(claim)
                  field.onChange(Array.from(next))
                }
                return (
                  <div className="space-y-4">
                    {grouped.map(([area, list]) => (
                      <div key={area} className="space-y-2">
                        <h3 className="text-xs uppercase text-muted-foreground tracking-wide">{area}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {(list ?? []).map((r) => {
                            const checked = set.has(r.routeKey)
                            const label = labelForPermission(r.routeKey)
                            return (
                              <div
                                key={r.routeKey}
                                className="flex items-start gap-2 rounded-md border p-2"
                              >
                                <Checkbox
                                  id={`perm-${r.routeKey}`}
                                  checked={checked}
                                  onCheckedChange={() => toggle(r.routeKey)}
                                  disabled={isSystem}
                                  className="mt-0.5"
                                />
                                <Label
                                  htmlFor={`perm-${r.routeKey}`}
                                  className="flex-1 cursor-pointer leading-tight space-y-0.5"
                                >
                                  <span className="font-medium">{label}</span>
                                  {r.controllerDescription ? (
                                    <span className="block text-xs text-muted-foreground">
                                      {r.controllerDescription}
                                    </span>
                                  ) : (
                                    <span className="block text-xs font-mono text-muted-foreground">
                                      {r.routeKey}
                                    </span>
                                  )}
                                </Label>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              }}
            />

            {current.isLoading || routes.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={formDisabled}>
                Save
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
