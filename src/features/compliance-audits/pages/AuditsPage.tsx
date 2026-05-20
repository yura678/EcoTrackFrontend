import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { AveragingWindow } from '@domain/measurement'
import { AVERAGING_WINDOW_LABELS } from '@domain/compliance/labels'
import { MEASURE_UNIT_DIMENSION_LABELS } from '@domain/emission-source'
import type { ComplianceAuditResult } from '@domain/compliance'
import { mapServerErrorsToForm } from '@/shared/forms/server-errors'
import { PageHeader } from '@/shared/layout/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Badge } from '@/shared/ui/badge'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/shared/ui/form'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { usePollutantsQuery } from '@features/pollutants/hooks/usePollutantsQuery'
import { useMeasureUnitsQuery } from '@features/measure-units/hooks/useMeasureUnitsQuery'
import { useScopeCascade } from '@features/emission-sources/hooks/useScopeCascade'

// Only the windows the backend audit (RawMeasurementQueries.PeriodToTimeSpan) can actually
// evaluate. Month1/Year1 are valid AveragingWindow values elsewhere but the audit returns
// null for them, so they're deliberately omitted here.
const AUDIT_PERIODS = ['Minute1', 'Minute10', 'HalfHour', 'Hour1', 'Hour24'] as const

const schema = z
  .object({
    emissionSourceId: z.string().min(1, 'Required'),
    pollutantId: z.string().min(1, 'Required'),
    limitValue: z
      .string()
      .refine((v) => v !== '' && Number.isFinite(Number(v)) && Number(v) > 0, {
        message: 'Must be greater than 0',
      }),
    limitUnitId: z.string().min(1, 'Required'),
    period: z.enum(AUDIT_PERIODS),
    from: z.string().min(1, 'Required'),
    to: z.string().min(1, 'Required'),
  })
  .superRefine((v, ctx) => {
    if (v.from && v.to && new Date(v.from) >= new Date(v.to)) {
      ctx.addIssue({ path: ['to'], code: 'custom', message: 'Must be after From' })
    }
  })

type Values = z.infer<typeof schema>

const empty: Values = {
  emissionSourceId: '',
  pollutantId: '',
  limitValue: '',
  limitUnitId: '',
  period: 'Hour1',
  from: '',
  to: '',
}

const pct = (v: number | null): string => (v === null ? '—' : `${(v * 100).toFixed(1)}%`)
const num = (v: number | null): string => (v === null ? '—' : v.toFixed(4).replace(/\.?0+$/, ''))

export default function AuditsPage() {
  const simulate = useUseCase((c) => c.complianceRepository.simulateAudit)
  const { data: pollutants = [] } = usePollutantsQuery()
  const { data: units = [] } = useMeasureUnitsQuery()

  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: empty })
  // Site/Installation are cascade scaffolding to pick a source — not audit parameters — so
  // they live in local state rather than the form. (Keeping them out of the form also avoids
  // form.watch(), which would bail the whole page out of React Compiler memoization.)
  const [siteId, setSiteId] = useState('')
  const [installationId, setInstallationId] = useState('')

  const { enterpriseId, sites, installations, sources } = useScopeCascade(siteId, installationId)

  const mutation = useMutation({
    mutationFn: async (v: Values): Promise<ComplianceAuditResult> =>
      R.getOrThrow(
        await simulate({
          emissionSourceId: Id<'EmissionSource'>(v.emissionSourceId),
          pollutantId: Id<'Pollutant'>(v.pollutantId),
          limitValue: Number(v.limitValue),
          limitUnitId: Id<'MeasureUnit'>(v.limitUnitId),
          period: v.period as AveragingWindow,
          from: new Date(v.from),
          to: new Date(v.to),
        }),
      ),
  })

  const handle = form.handleSubmit(async (v) => {
    try {
      await mutation.mutateAsync(v)
    } catch (e) {
      mapServerErrorsToForm(e, form)
    }
  })

  const result = mutation.data ?? null

  return (
    <>
      <PageHeader
        title="Compliance audits"
        description="Simulate a limit against historical data without persisting"
      />
      <Card>
        <CardHeader>
          <CardTitle>Audit simulator</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={handle} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>Site *</Label>
                  <Select
                    value={siteId}
                    onValueChange={(v) => {
                      setSiteId(v)
                      setInstallationId('')
                      form.setValue('emissionSourceId', '')
                    }}
                    disabled={enterpriseId === null || sites.isLoading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={sites.isLoading ? 'Loading…' : 'Choose site…'} />
                    </SelectTrigger>
                    <SelectContent>
                      {(sites.data ?? []).map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Installation *</Label>
                  <Select
                    value={installationId}
                    onValueChange={(v) => {
                      setInstallationId(v)
                      form.setValue('emissionSourceId', '')
                    }}
                    disabled={siteId === '' || installations.isLoading}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          siteId === ''
                            ? 'Choose site first'
                            : installations.isLoading
                              ? 'Loading…'
                              : 'Choose installation…'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {(installations.data ?? []).map((i) => (
                        <SelectItem key={i.id} value={i.id}>
                          {i.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <FormField
                  control={form.control}
                  name="emissionSourceId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Emission source *</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={installationId === '' || sources.isLoading}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue
                              placeholder={
                                installationId === ''
                                  ? 'Choose installation first'
                                  : sources.isLoading
                                    ? 'Loading…'
                                    : 'Choose source…'
                              }
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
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
                  name="pollutantId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pollutant *</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Choose pollutant…" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {pollutants.map((p) => (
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
                  name="limitValue"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Limit value *</FormLabel>
                      <FormControl>
                        <Input type="number" step="any" min={0} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="limitUnitId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Unit *</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Choose unit…" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {units.map((u) => (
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
                  name="period"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Averaging period *</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {AUDIT_PERIODS.map((p) => (
                            <SelectItem key={p} value={p}>
                              {AVERAGING_WINDOW_LABELS[p]}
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
                  name="from"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>From *</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="to"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>To *</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                  Simulate
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {result ? <AuditResultCard result={result} /> : null}
    </>
  )
}

const AuditResultCard = ({ result }: { result: ComplianceAuditResult }) => {
  const noData = result.bucketsWithData === 0
  const compliant = !noData && result.exceedanceBuckets === 0
  const verdict = noData
    ? { label: 'No data in range', variant: 'secondary' as const }
    : compliant
      ? { label: 'Compliant', variant: 'default' as const }
      : {
          label: `Exceeded ${result.exceedanceBuckets} / ${result.bucketsWithData} windows`,
          variant: 'destructive' as const,
        }
  const lowAvailability = !noData && result.dataAvailability < 0.75

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Result</CardTitle>
        <Badge variant={verdict.variant}>{verdict.label}</Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 text-sm">
          <Stat label="Limit" value={`${num(result.limitValueInBase)} ${result.limitUnitSymbol}`} />
          <Stat label="Max value" value={`${num(result.maxValueInBase)} ${result.limitUnitSymbol}`} />
          <Stat label="Avg value" value={`${num(result.avgValueInBase)} ${result.limitUnitSymbol}`} />
          <Stat
            label="Max ratio"
            value={result.maxRatio === null ? '—' : `${result.maxRatio.toFixed(2)}×`}
            emphasis={result.maxRatio !== null && result.maxRatio > 1}
          />
          <Stat label="Exceedance rate" value={pct(result.exceedanceRate)} />
          <Stat
            label="Data availability"
            value={pct(result.dataAvailability)}
            emphasis={lowAvailability}
          />
          <Stat label="Windows with data" value={`${result.bucketsWithData} / ${result.totalBuckets}`} />
          <Stat label="Period" value={AVERAGING_WINDOW_LABELS[result.period]} />
        </div>
        {lowAvailability ? (
          <p className="text-xs text-muted-foreground">
            Low data availability ({pct(result.dataAvailability)}) — the period is sparsely
            covered, so the verdict may not be representative.
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}

const Stat = ({
  label,
  value,
  emphasis,
}: {
  label: string
  value: string
  emphasis?: boolean
}) => (
  <div className="space-y-0.5">
    <div className="text-xs text-muted-foreground">{label}</div>
    <div className={emphasis ? 'font-semibold text-destructive' : 'font-medium'}>{value}</div>
  </div>
)
