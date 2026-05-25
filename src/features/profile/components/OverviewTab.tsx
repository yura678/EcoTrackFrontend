import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { Edit2, Save, X, ShieldCheck } from 'lucide-react'
import { z } from 'zod'
import { labelForPermission, type MyProfileInfo } from '@domain/auth'
import { useActiveEnterpriseId } from '@stores/session.store'
import { mapServerErrorsToForm } from '@/shared/forms/server-errors'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/shared/ui/form'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { useUpdateMyProfile } from '../hooks/useUpdateMyProfile'

interface Props {
  readonly profile: MyProfileInfo
}

const membershipColumns = (
  currentEnterpriseId: string | null,
): readonly ColumnDef<MyProfileInfo['memberships'][number]>[] => [
  {
    key: 'enterprise',
    header: 'Enterprise',
    cell: (m) => (
      <div className="flex items-center gap-2">
        <span>{m.enterpriseName}</span>
        {m.enterpriseId === currentEnterpriseId ? <Badge variant="secondary">Current</Badge> : null}
      </div>
    ),
  },
  { key: 'role', header: 'Role', cell: (m) => m.roleDisplayName ?? m.roleName, width: '180px' },
  { key: 'joined', header: 'Joined', cell: (m) => format(m.joinedAt, 'yyyy-MM-dd'), width: '140px' },
]

const schema = z.object({
  name: z.string().min(1, 'Required').max(255, 'Max 255 characters'),
  familyName: z.string().min(1, 'Required').max(255, 'Max 255 characters'),
})

type Values = z.infer<typeof schema>

// Backend uses `Name` / `FamilyName` — the form fields share those exact paths after lowerFirst,
// so no fieldMap override is needed here.

export const OverviewTab = ({ profile }: Props) => {
  const activeEnterpriseId = useActiveEnterpriseId()
  const updateMutation = useUpdateMyProfile()

  const [editing, setEditing] = useState(false)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: profile.name ?? '', familyName: profile.familyName ?? '' },
  })

  const startEdit = () => {
    form.reset({ name: profile.name ?? '', familyName: profile.familyName ?? '' })
    setEditing(true)
  }
  const cancel = () => setEditing(false)

  const save = form.handleSubmit(async (v) => {
    try {
      await updateMutation.mutateAsync({ name: v.name.trim(), familyName: v.familyName.trim() })
      setEditing(false)
    } catch (e) {
      mapServerErrorsToForm(e, form)
    }
  })

  const activeMembership = profile.memberships.find((m) => m.enterpriseId === activeEnterpriseId)
  const uniquePermissions = Array.from(new Set(profile.permissions))

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle>Personal info</CardTitle>
            <CardDescription>Your name as it appears in EcoTrack.</CardDescription>
          </div>
          {!editing ? (
            <Button variant="ghost" size="sm" onClick={startEdit}>
              <Edit2 className="mr-2 size-4" /> Edit
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-3">
          {editing ? (
            <Form {...form}>
              <form onSubmit={save} className="space-y-3">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First name</FormLabel>
                      <FormControl>
                        <Input maxLength={255} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="familyName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Family name</FormLabel>
                      <FormControl>
                        <Input maxLength={255} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={cancel}
                    disabled={updateMutation.isPending}
                  >
                    <X className="mr-2 size-4" /> Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={updateMutation.isPending}>
                    <Save className="mr-2 size-4" /> Save
                  </Button>
                </div>
              </form>
            </Form>
          ) : (
            <>
              <div className="space-y-1">
                <Label>First name</Label>
                <Input value={profile.name ?? ''} disabled />
              </div>
              <div className="space-y-1">
                <Label>Family name</Label>
                <Input value={profile.familyName ?? ''} disabled />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>Identity used for sign-in.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Email</span>
            <span>{profile.email}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Email confirmed</span>
            {profile.emailConfirmed ? (
              <Badge variant="secondary">
                <ShieldCheck className="mr-1 size-3" /> Confirmed
              </Badge>
            ) : (
              <Badge variant="destructive">Not confirmed</Badge>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Active enterprise</span>
            <span>{activeMembership?.enterpriseName ?? '—'}</span>
          </div>
          <div className="flex items-start justify-between gap-3">
            <span className="text-muted-foreground">Role here</span>
            <span className="text-right">
              {activeMembership ? activeMembership.roleDisplayName ?? activeMembership.roleName : '—'}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Memberships</CardTitle>
          <CardDescription>
            Enterprises you belong to. Use the enterprise switcher in the topbar to change the active context.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={membershipColumns(activeEnterpriseId)}
            rows={profile.memberships}
            rowKey={(m) => m.enterpriseId}
            emptyTitle="No memberships"
            emptyDescription="You don't belong to any enterprise yet."
          />
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Access</CardTitle>
          <CardDescription>Roles and effective permissions for your active context.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Roles</div>
            <div className="flex flex-wrap gap-1.5">
              {profile.roles.length === 0 ? (
                <span className="text-sm text-muted-foreground">—</span>
              ) : (
                profile.roles.map((r) => (
                  <Badge key={r} variant="outline">
                    {r}
                  </Badge>
                ))
              )}
            </div>
          </div>

          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Permissions</div>
            {profile.isSuperAdmin ? (
              <div className="text-sm flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" />
                Super-admin — full access to all features.
              </div>
            ) : uniquePermissions.length === 0 ? (
              <span className="text-sm text-muted-foreground">No permissions granted in this context.</span>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {uniquePermissions.map((p) => (
                  <Badge key={p} variant="secondary">
                    {labelForPermission(p)}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
