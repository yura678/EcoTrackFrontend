import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { ResolutionReason } from '@domain/compliance'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { Textarea } from '@/shared/ui/textarea'
import { useBulkCloseComplianceEvents } from '../hooks/useBulkCloseComplianceEvents'
import { REASONS } from '../close-reasons'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly ids: readonly Id<'ComplianceEvent'>[]
  // Called after a successful bulk close so the page can clear its selection.
  readonly onClosed: () => void
}

const schema = z
  .object({
    reason: z.enum(REASONS, { message: 'Required' }),
    note: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.reason === 'Other' && v.note.trim() === '') {
      ctx.addIssue({ path: ['note'], code: 'custom', message: 'A note is required when reason is Other' })
    }
  })

type Values = z.infer<typeof schema>

export const BulkCloseEventsDialog = ({ open, onOpenChange, ids, onClosed }: Props) => {
  const mutation = useBulkCloseComplianceEvents()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { reason: undefined as unknown as ResolutionReason, note: '' },
  })

  useEffect(() => {
    if (!open) return
    form.reset({ reason: undefined as unknown as ResolutionReason, note: '' })
  }, [open, form])

  const reason = form.watch('reason')

  const handle = form.handleSubmit(async (v) => {
    if (ids.length === 0) return
    const trimmed = v.note.trim()
    try {
      await mutation.mutateAsync({
        ids,
        reason: v.reason as ResolutionReason,
        note: trimmed.length > 0 ? trimmed : undefined,
      })
      onClosed()
      onOpenChange(false)
    } catch (e) {
      mapServerErrorsToForm(e, form)
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Close {ids.length} event{ids.length === 1 ? '' : 's'}</DialogTitle>
          <DialogDescription>
            One resolution reason and note are applied to every selected event.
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
                  <Select value={field.value ?? ''} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose…" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {REASONS.map((r) => (
                        <SelectItem key={r} value={r}>
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note{reason === 'Other' ? ' *' : ' (optional)'}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={
                        reason === 'Other'
                          ? 'Describe what happened.'
                          : 'Add a note for the audit trail (optional).'
                      }
                      rows={4}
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
              <Button type="submit" variant="destructive" disabled={mutation.isPending || ids.length === 0}>
                Close event{ids.length === 1 ? '' : 's'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
