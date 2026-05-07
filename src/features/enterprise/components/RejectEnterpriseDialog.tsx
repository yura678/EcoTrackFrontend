import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { Enterprise } from '@domain/enterprise'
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
import { Textarea } from '@/shared/ui/textarea'
import { useRejectEnterprise } from '../hooks/useRejectEnterprise'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly enterprise: Enterprise | null
}

const schema = z.object({
  reason: z.string().min(1, 'Required'),
})

type Values = z.infer<typeof schema>

export const RejectEnterpriseDialog = ({ open, onOpenChange, enterprise }: Props) => {
  const mutation = useRejectEnterprise()
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { reason: '' } })

  useEffect(() => {
    if (!open) return
    form.reset({ reason: '' })
  }, [open, form])

  const handle = form.handleSubmit(async (v) => {
    if (!enterprise) return
    try {
      await mutation.mutateAsync({ id: enterprise.id, reason: v.reason.trim() })
      onOpenChange(false)
    } catch (e) {
      mapServerErrorsToForm(e, form)
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reject {enterprise?.name ?? 'enterprise'}?</DialogTitle>
          <DialogDescription>
            Enterprise admins receive an email with this reason. The decision is recorded in the
            audit trail and cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={handle} className="space-y-3">
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Explain why this enterprise is being rejected."
                      rows={4}
                      autoFocus
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={mutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={mutation.isPending || enterprise === null}
              >
                Reject
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
