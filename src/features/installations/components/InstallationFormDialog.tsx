import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { Id } from '@domain/shared'
import {
  INSTALLATION_STATUSES,
  INSTALLATION_STATUS_LABELS,
  type Installation,
  type InstallationStatus,
} from '@domain/enterprise'
import { useIedCategoriesQuery } from '@features/ied-categories/hooks/useIedCategoriesQuery'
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
import { useCreateInstallation } from '../hooks/useCreateInstallation'
import { useUpdateInstallation } from '../hooks/useUpdateInstallation'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly siteId?: Id<'Site'>
  readonly initial?: Installation
}

const schema = z.object({
  name: z.string().min(1, 'Required').max(255, 'Max 255 characters'),
  iedCategoryId: z.string().uuid('Select an IED category'),
  status: z.enum(INSTALLATION_STATUSES),
})

type Values = z.infer<typeof schema>

const empty: Values = { name: '', iedCategoryId: '', status: 'Operating' }

export const InstallationFormDialog = ({ open, onOpenChange, siteId, initial }: Props) => {
  const isEdit = initial !== undefined
  const ied = useIedCategoriesQuery()
  const createMutation = useCreateInstallation()
  const updateMutation = useUpdateInstallation()

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: empty,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      initial
        ? { name: initial.name, iedCategoryId: initial.iedCategoryId, status: initial.status }
        : empty,
    )
  }, [open, initial, form])

  const targetSiteId = initial?.siteId ?? siteId ?? null
  const submitting = createMutation.isPending || updateMutation.isPending

  const handle = form.handleSubmit(async (v) => {
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({
          id: initial.id,
          input: { name: v.name.trim(), iedCategoryId: v.iedCategoryId as Id<'IedCategory'> },
        })
      } else {
        if (!targetSiteId) return
        await createMutation.mutateAsync({
          siteId: targetSiteId,
          name: v.name.trim(),
          iedCategoryId: v.iedCategoryId as Id<'IedCategory'>,
          status: v.status as InstallationStatus,
        })
      }
      onOpenChange(false)
    } catch (e) {
      mapServerErrorsToForm(e, form)
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit installation' : 'New installation'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Rename or reclassify this installation. Status is changed on the details page.'
              : 'Add an installation to the selected site.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={handle} className="space-y-3">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name *</FormLabel>
                  <FormControl>
                    <Input maxLength={255} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="iedCategoryId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>IED category *</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={ied.isLoading ? 'Loading…' : 'Choose category…'} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(ied.data ?? []).map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.code}
                          {c.description ? ` — ${c.description}` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {!isEdit ? (
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Initial status</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {INSTALLATION_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {INSTALLATION_STATUS_LABELS[s]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting || (!isEdit && !targetSiteId)}>
                {isEdit ? 'Save' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
