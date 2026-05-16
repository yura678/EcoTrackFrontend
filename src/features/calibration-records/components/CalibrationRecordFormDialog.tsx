import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { addMonths, format } from 'date-fns'
import { z } from 'zod'
import type { Id } from '@domain/shared'
import type { CalibrationRecord } from '@domain/monitoring'
import { useCurrentUser } from '@stores/session.store'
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
import { Textarea } from '@/shared/ui/textarea'
import { useCreateCalibrationRecord } from '../hooks/useCreateCalibrationRecord'
import { useUpdateCalibrationRecord } from '../hooks/useUpdateCalibrationRecord'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly deviceId: Id<'MonitoringDevice'>
  readonly initial?: CalibrationRecord
}

const CALIBRATION_TYPES = ['Qal2', 'Ast', 'Span', 'Zero', 'Internal'] as const
const CALIBRATION_RESULTS = ['Pass', 'Fail'] as const

const toDateInput = (d: Date): string => format(d, 'yyyy-MM-dd')

const schema = z
  .object({
    type: z.enum(CALIBRATION_TYPES),
    result: z.enum(CALIBRATION_RESULTS),
    performedAt: z.string().min(1, 'Required'),
    nextDueAt: z.string().min(1, 'Required'),
    performedBy: z.string().min(1, 'Required').max(255, 'Max 255 characters'),
    certificateNumber: z.string().max(100, 'Max 100 characters'),
    notes: z.string().max(1000, 'Max 1000 characters'),
  })
  .superRefine((v, ctx) => {
    const performed = new Date(v.performedAt)
    const due = new Date(v.nextDueAt)
    if (Number.isNaN(performed.getTime())) {
      ctx.addIssue({ path: ['performedAt'], code: 'custom', message: 'Invalid date' })
    }
    if (Number.isNaN(due.getTime())) {
      ctx.addIssue({ path: ['nextDueAt'], code: 'custom', message: 'Invalid date' })
    }
    if (!Number.isNaN(performed.getTime()) && !Number.isNaN(due.getTime()) && due <= performed) {
      ctx.addIssue({
        path: ['nextDueAt'],
        code: 'custom',
        message: 'Next due must be after Performed at',
      })
    }
  })

type Values = z.infer<typeof schema>

const fullName = (user: { name: string | null; familyName: string | null } | null): string =>
  user ? [user.name, user.familyName].filter(Boolean).join(' ').trim() : ''

const initialValues = (
  initial: CalibrationRecord | undefined,
  currentUserName: string,
): Values => {
  if (initial) {
    return {
      type: initial.type,
      result: initial.result,
      performedAt: toDateInput(initial.performedAt),
      nextDueAt: toDateInput(initial.nextDueAt),
      performedBy: initial.performedBy,
      certificateNumber: initial.certificateNumber ?? '',
      notes: initial.notes ?? '',
    }
  }
  const today = new Date()
  return {
    type: 'Qal2',
    result: 'Pass',
    performedAt: toDateInput(today),
    nextDueAt: toDateInput(addMonths(today, 12)),
    performedBy: currentUserName,
    certificateNumber: '',
    notes: '',
  }
}

export const CalibrationRecordFormDialog = ({ open, onOpenChange, deviceId, initial }: Props) => {
  const isEdit = initial !== undefined
  const currentUser = useCurrentUser()
  const createMutation = useCreateCalibrationRecord()
  const updateMutation = useUpdateCalibrationRecord()

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: initialValues(undefined, ''),
  })

  useEffect(() => {
    if (!open) return
    form.reset(initialValues(initial, fullName(currentUser)))
  }, [open, initial, currentUser, form])

  // Auto-recalculate NextDueAt when PerformedAt changes, unless the user already edited it
  // manually since the dialog opened. We detect "manually edited" by comparing the current
  // nextDueAt against the auto-suggested value for the previous performedAt — once they
  // diverge, future PerformedAt edits leave nextDueAt alone.
  const handlePerformedAtChange = (value: string) => {
    const prevPerformed = form.getValues('performedAt')
    const prevDue = form.getValues('nextDueAt')
    const prevDate = prevPerformed ? new Date(prevPerformed) : null
    const expectedPrevDue =
      prevDate && !Number.isNaN(prevDate.getTime()) ? toDateInput(addMonths(prevDate, 12)) : ''
    const userTouchedDue = prevDue !== expectedPrevDue

    form.setValue('performedAt', value, { shouldValidate: true })
    if (!userTouchedDue && value) {
      const parsed = new Date(value)
      if (!Number.isNaN(parsed.getTime())) {
        form.setValue('nextDueAt', toDateInput(addMonths(parsed, 12)), { shouldValidate: true })
      }
    }
  }

  const submitting = createMutation.isPending || updateMutation.isPending

  const handle = form.handleSubmit(async (v) => {
    const trimmedCertificate = v.certificateNumber.trim()
    const trimmedNotes = v.notes.trim()
    const input = {
      type: v.type,
      performedAt: new Date(v.performedAt),
      nextDueAt: new Date(v.nextDueAt),
      result: v.result,
      performedBy: v.performedBy.trim(),
      certificateNumber: trimmedCertificate ? trimmedCertificate : undefined,
      notes: trimmedNotes ? trimmedNotes : undefined,
    }
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: initial.id, deviceId, input })
      } else {
        await createMutation.mutateAsync({ deviceId, input })
      }
      onOpenChange(false)
    } catch (e) {
      mapServerErrorsToForm(e, form)
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit calibration' : 'Record calibration'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update details of this calibration. Audit log captures the change.'
              : 'Document a calibration event for this monitoring device.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={handle} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type *</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CALIBRATION_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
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
              name="result"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Result *</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CALIBRATION_RESULTS.map((r) => (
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
              name="performedAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Performed at *</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      value={field.value}
                      onChange={(e) => handlePerformedAtChange(e.target.value)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="nextDueAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Next due *</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="performedBy"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Performed by *</FormLabel>
                  <FormControl>
                    <Input maxLength={255} placeholder="Technician or organization name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="certificateNumber"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Certificate number</FormLabel>
                  <FormControl>
                    <Input maxLength={100} placeholder="Optional" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      maxLength={1000}
                      rows={3}
                      placeholder="Adjustments performed, observed drift, deviations from procedure, etc."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="md:col-span-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {isEdit ? 'Save' : 'Record'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
