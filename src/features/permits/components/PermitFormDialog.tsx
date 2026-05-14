import { useEffect } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, X } from 'lucide-react'
import { z } from 'zod'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { Id } from '@domain/shared'
import type {
  EmissionLimit,
  LimitPeriod,
  LimitType,
  Permit,
  PermitType,
} from '@domain/permit'
import { MEASURE_UNIT_DIMENSION_LABELS } from '@domain/emission-source'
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
import { useCreatePermit } from '../hooks/useCreatePermit'
import { useUpdatePermit } from '../hooks/useUpdatePermit'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly installationId?: Id<'Installation'>
  readonly initial?: Permit
}

const PERMIT_TYPES = ['Integrated', 'Air', 'Water'] as const
const LIMIT_TYPES = ['Concentration', 'MassFlow', 'AnnualLoad'] as const
const LIMIT_PERIODS = [
  'Minute1',
  'Minute10',
  'HalfHour',
  'Hour1',
  'Hour24',
  'Month1',
  'Year1',
] as const

const TARGET_INSTALLATION = '__installation__'

const limitSchema = z
  .object({
    id: z.string().optional(),
    pollutantId: z.string().min(1, 'Required'),
    target: z.string().min(1, 'Required'),
    value: z.string().refine((v) => v !== '' && Number.isFinite(Number(v)) && Number(v) > 0, {
      message: 'Must be greater than 0',
    }),
    unitId: z.string().min(1, 'Required'),
    limitType: z.enum(LIMIT_TYPES),
    period: z.enum(LIMIT_PERIODS),
    validFrom: z.string().min(1, 'Required'),
    validTo: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.validFrom && v.validTo) {
      const from = new Date(v.validFrom)
      const to = new Date(v.validTo)
      if (!Number.isNaN(from.getTime()) && !Number.isNaN(to.getTime()) && to < from) {
        ctx.addIssue({ path: ['validTo'], code: 'custom', message: 'Must be on or after Valid from' })
      }
    }
  })

const schema = z
  .object({
    number: z.string().min(1, 'Required').max(50, 'Max 50 characters'),
    permitType: z.enum(PERMIT_TYPES),
    authority: z.string().min(1, 'Required').max(200, 'Max 200 characters'),
    notes: z.string().max(1000, 'Max 1000 characters'),
    issuedAt: z.string().min(1, 'Required'),
    validUntil: z.string().min(1, 'Required'),
    limits: z.array(limitSchema).min(1, 'At least one emission limit is required'),
  })
  .superRefine((v, ctx) => {
    if (v.issuedAt && v.validUntil) {
      if (new Date(v.issuedAt) >= new Date(v.validUntil)) {
        ctx.addIssue({ path: ['validUntil'], code: 'custom', message: 'Must be after Issued at' })
      }
    }
  })

type Values = z.infer<typeof schema>

const toDateInput = (d: Date | null | undefined): string => (d ? d.toISOString().slice(0, 10) : '')

const emptyLimit = (): Values['limits'][number] => ({
  pollutantId: '',
  target: TARGET_INSTALLATION,
  value: '',
  unitId: '',
  limitType: 'Concentration',
  period: 'Hour1',
  validFrom: toDateInput(new Date()),
  validTo: '',
})

const limitToFormValue = (limit: EmissionLimit): Values['limits'][number] => ({
  id: limit.id,
  pollutantId: limit.pollutantId,
  target: limit.emissionSourceId ?? TARGET_INSTALLATION,
  value: String(limit.value),
  unitId: limit.unitId,
  limitType: limit.limitType,
  period: limit.period,
  validFrom: toDateInput(limit.validFrom),
  validTo: toDateInput(limit.validTo),
})

const empty: Values = {
  number: '',
  permitType: 'Integrated',
  authority: '',
  notes: '',
  issuedAt: '',
  validUntil: '',
  limits: [emptyLimit()],
}

export const PermitFormDialog = ({ open, onOpenChange, installationId, initial }: Props) => {
  const isEdit = initial !== undefined
  const targetInstallationId = initial?.installationId ?? installationId
  const createMutation = useCreatePermit()
  const updateMutation = useUpdatePermit()

  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: empty })
  const fieldArray = useFieldArray({ control: form.control, name: 'limits' })

  useEffect(() => {
    if (!open) return
    form.reset(
      initial
        ? {
            number: initial.number,
            permitType: initial.permitType as PermitType,
            authority: initial.authority,
            notes: initial.notes ?? '',
            issuedAt: toDateInput(initial.issuedAt),
            validUntil: toDateInput(initial.validUntil),
            limits: initial.limits.length > 0 ? initial.limits.map(limitToFormValue) : [emptyLimit()],
          }
        : empty,
    )
  }, [open, initial, form])

  const fetchPollutants = useUseCase((c) => c.pollutantRepository.listAll)
  const fetchUnits = useUseCase((c) => c.measureUnitRepository.listAll)
  const fetchSources = useUseCase((c) => c.emissionSourceRepository.getPage)

  const pollutants = useQuery({
    queryKey: ['pollutants', 'list'],
    queryFn: async () => R.getOrThrow(await fetchPollutants()),
    enabled: open,
    staleTime: 5 * 60_000,
  })
  const units = useQuery({
    queryKey: ['measure-units', 'list'],
    queryFn: async () => R.getOrThrow(await fetchUnits()),
    enabled: open,
    staleTime: 5 * 60_000,
  })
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
    if (!targetInstallationId) return
    const input = {
      number: v.number.trim(),
      permitType: v.permitType as PermitType,
      authority: v.authority.trim(),
      notes: v.notes.trim() ? v.notes.trim() : undefined,
      issuedAt: new Date(v.issuedAt),
      validUntil: new Date(v.validUntil),
      limits: v.limits.map((l) => ({
        id: l.id as Id<'Limit'> | undefined,
        value: Number(l.value),
        limitType: l.limitType as LimitType,
        period: l.period as LimitPeriod,
        pollutantId: l.pollutantId as Id<'Pollutant'>,
        unitId: l.unitId as Id<'MeasureUnit'>,
        emissionSourceId:
          l.target === TARGET_INSTALLATION ? undefined : (l.target as Id<'EmissionSource'>),
        installationId: l.target === TARGET_INSTALLATION ? targetInstallationId : undefined,
        validFrom: new Date(l.validFrom),
        validTo: l.validTo ? new Date(l.validTo) : undefined,
      })),
    }
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: initial.id, input })
      } else {
        await createMutation.mutateAsync({ installationId: targetInstallationId, input })
      }
      onOpenChange(false)
    } catch (e) {
      // The mutation hook already surfaces the toast; here we only need to attach the
      // server's field-level errors to the form so they render under the inputs.
      mapServerErrorsToForm(e, form)
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit permit' : 'New permit'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update permit details and emission limits. The full limit list is replaced on save.'
              : 'Issue a new environmental permit for the installation. At least one emission limit is required.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={handle} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Number *</FormLabel>
                    <FormControl>
                      <Input maxLength={50} placeholder="e.g. UA-2026-001" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="permitType"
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
                        {PERMIT_TYPES.map((t) => (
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
                name="authority"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Issuing authority *</FormLabel>
                    <FormControl>
                      <Input maxLength={200} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="issuedAt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Issued at *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="validUntil"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valid until *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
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
                        placeholder="Optional conditions, restrictions, or comments."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="border rounded-md p-3 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Emission limits *</h3>
                <Button type="button" variant="outline" size="sm" onClick={() => fieldArray.append(emptyLimit())}>
                  <Plus className="mr-1 size-4" /> Add limit
                </Button>
              </div>

              {fieldArray.fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 border-t pt-3 first:border-t-0 first:pt-0"
                >
                  <div className="flex items-center gap-2 md:col-span-2 lg:col-span-4">
                    <span className="text-xs text-muted-foreground">Limit #{index + 1}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="ml-auto"
                      onClick={() => fieldArray.remove(index)}
                      disabled={fieldArray.fields.length <= 1}
                      aria-label="Remove limit"
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                  <FormField
                    control={form.control}
                    name={`limits.${index}.pollutantId`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pollutant *</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={pollutants.isLoading ? 'Loading…' : 'Choose…'} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {(pollutants.data ?? []).map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                {p.code} — {p.name}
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
                    name={`limits.${index}.target`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target *</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value={TARGET_INSTALLATION}>Whole installation</SelectItem>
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
                    name={`limits.${index}.value`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Value *</FormLabel>
                        <FormControl>
                          <Input type="number" step="any" min={0} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`limits.${index}.unitId`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Unit *</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={units.isLoading ? 'Loading…' : 'Choose…'} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {(units.data ?? []).map((u) => (
                              <SelectItem key={u.id} value={u.id}>
                                {u.symbol} — {MEASURE_UNIT_DIMENSION_LABELS[u.dimension]}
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
                    name={`limits.${index}.limitType`}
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
                            {LIMIT_TYPES.map((t) => (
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
                    name={`limits.${index}.period`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Period *</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {LIMIT_PERIODS.map((p) => (
                              <SelectItem key={p} value={p}>
                                {p}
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
                    name={`limits.${index}.validFrom`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Valid from *</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`limits.${index}.validTo`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Valid to</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              ))}
              {form.formState.errors.limits?.root ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.limits.root.message}
                </p>
              ) : null}
            </div>

            <DialogFooter>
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
