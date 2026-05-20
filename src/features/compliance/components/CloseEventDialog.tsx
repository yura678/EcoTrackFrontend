import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { ComplianceEvent, ResolutionReason } from '@domain/compliance'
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
import { useCloseComplianceEvent } from '../hooks/useCloseComplianceEvent'
import { REASONS } from '../close-reasons'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly event: ComplianceEvent | null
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

export const CloseEventDialog = ({ open, onOpenChange, event }: Props) => {
  const mutation = useCloseComplianceEvent()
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
    if (!event) return
    const trimmed = v.note.trim()
    try {
      await mutation.mutateAsync({
        id: event.id,
        reason: v.reason as ResolutionReason,
        note: trimmed.length > 0 ? trimmed : undefined,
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
          <DialogTitle>Close compliance event</DialogTitle>
          <DialogDescription>
            {event
              ? `${event.eventType} detected ${event.detectedAt.toISOString().slice(0, 16).replace('T', ' ')}`
              : 'Select a resolution reason.'}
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
              <Button type="submit" variant="destructive" disabled={mutation.isPending || event === null}>
                Close event
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
