import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { Id } from '@domain/shared'
import type {
  DeviceStatus,
  MonitoringDevice,
  MonitoringDeviceType,
} from '@domain/monitoring'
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
import { useCreateMonitoringDevice } from '../hooks/useCreateMonitoringDevice'
import { useUpdateMonitoringDevice } from '../hooks/useUpdateMonitoringDevice'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly installationId?: Id<'Installation'>
  readonly initial?: MonitoringDevice
}

const DEVICE_TYPES = ['CEMS', 'Sampler', 'FlowMeter'] as const
const DEVICE_STATUSES = ['Operational', 'Offline', 'Maintenance', 'Decommissioned'] as const

const SOURCE_NONE = '__none__'

const schema = z.object({
  model: z.string().min(1, 'Required').max(100, 'Max 100 characters'),
  serialNumber: z.string().min(1, 'Required').max(100, 'Max 100 characters'),
  type: z.enum(DEVICE_TYPES),
  status: z.enum(DEVICE_STATUSES),
  notes: z.string().max(1000, 'Max 1000 characters'),
  emissionSourceId: z.string(),
})

type Values = z.infer<typeof schema>

const empty: Values = {
  model: '',
  serialNumber: '',
  type: 'CEMS',
  status: 'Operational',
  notes: '',
  emissionSourceId: SOURCE_NONE,
}

export const MonitoringDeviceFormDialog = ({
  open,
  onOpenChange,
  installationId,
  initial,
}: Props) => {
  const isEdit = initial !== undefined
  const targetInstallationId = initial?.installationId ?? installationId
  const createMutation = useCreateMonitoringDevice()
  const updateMutation = useUpdateMonitoringDevice()

  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: empty })

  useEffect(() => {
    if (!open) return
    form.reset(
      initial
        ? {
            model: initial.model,
            serialNumber: initial.serialNumber,
            type: initial.type as MonitoringDeviceType,
            status: initial.status as DeviceStatus,
            notes: initial.notes ?? '',
            emissionSourceId: initial.emissionSourceId ?? SOURCE_NONE,
          }
        : empty,
    )
  }, [open, initial, form])

  const fetchSources = useUseCase((c) => c.emissionSourceRepository.getPage)
  const sources = useQuery({
    queryKey: ['emission-sources', 'list', targetInstallationId, 1, 'All', false],
    queryFn: async () =>
      R.getOrThrow(
        await fetchSources({
          installationId: targetInstallationId!,
          page: 1,
          pageSize: 200,
        }),
      ),
    enabled: open && targetInstallationId !== undefined,
    staleTime: 60_000,
  })

  const submitting = createMutation.isPending || updateMutation.isPending

  const handle = form.handleSubmit(async (v) => {
    const emissionSourceId =
      v.emissionSourceId === SOURCE_NONE ? undefined : (v.emissionSourceId as Id<'EmissionSource'>)
    const trimmedNotes = v.notes.trim()
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({
          id: initial.id,
          input: {
            status: v.status as DeviceStatus,
            notes: trimmedNotes ? trimmedNotes : undefined,
            emissionSourceId,
          },
        })
      } else {
        if (!targetInstallationId) return
        await createMutation.mutateAsync({
          installationId: targetInstallationId,
          input: {
            model: v.model.trim(),
            serialNumber: v.serialNumber.trim(),
            type: v.type as MonitoringDeviceType,
            status: v.status as DeviceStatus,
            notes: trimmedNotes ? trimmedNotes : undefined,
            emissionSourceId,
          },
        })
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
          <DialogTitle>{isEdit ? 'Edit monitoring device' : 'New monitoring device'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update status, notes, or the linked emission source. Model, serial number, and type are fixed after creation.'
              : 'Register a continuous monitoring device for the installation.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={handle} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="model"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Model *</FormLabel>
                  <FormControl>
                    <Input maxLength={100} disabled={isEdit} placeholder="e.g. ABB AO2000" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="serialNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Serial number *</FormLabel>
                  <FormControl>
                    <Input maxLength={100} disabled={isEdit} placeholder="e.g. SN-001234" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type *</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange} disabled={isEdit}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {DEVICE_TYPES.map((t) => (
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
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status *</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {DEVICE_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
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
              name="emissionSourceId"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Emission source</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={sources.isLoading ? 'Loading…' : 'Choose…'} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={SOURCE_NONE}>None (installation-level)</SelectItem>
                      {(sources.data?.items ?? []).map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.code} ({s.medium})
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
              name="notes"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea maxLength={1000} rows={3} placeholder="Optional commissioning notes, location details, etc." {...field} />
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
              <Button type="submit" disabled={submitting || (!isEdit && !targetInstallationId)}>
                {isEdit ? 'Save' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
