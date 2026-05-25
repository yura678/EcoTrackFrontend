import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { z } from 'zod'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { Id } from '@domain/shared'
import type { Enterprise, EnterpriseStatus, RiskGroup, Sector } from '@domain/enterprise'
import { mapServerErrorsToForm } from '@/shared/forms/server-errors'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/shared/ui/form'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { LoadingState } from '@/shared/feedback/LoadingState'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { useUpdateMyEnterprise } from '@features/enterprise/hooks/useUpdateMyEnterprise'

const RISK_GROUPS = ['None', 'Minor', 'Average', 'High'] as const

const coerceRiskGroup = (raw: unknown): RiskGroup => {
  if (typeof raw === 'number' && raw >= 0 && raw < RISK_GROUPS.length) return RISK_GROUPS[raw]
  if (typeof raw === 'string' && (RISK_GROUPS as readonly string[]).includes(raw)) {
    return raw as RiskGroup
  }
  return 'None'
}

const statusVariant = (s: EnterpriseStatus): 'default' | 'secondary' | 'destructive' | 'outline' => {
  if (s === 'Active') return 'default'
  if (s === 'Pending') return 'secondary'
  return 'destructive'
}

export const MyEnterpriseTab = () => {
  const fetchEnterprise = useUseCase((c) => c.enterpriseRepository.getCurrent)
  const fetchSectors = useUseCase((c) => c.sectorRepository.listAll)

  const enterprise = useQuery({
    queryKey: ['enterprises', 'current'],
    queryFn: async () => R.getOrThrow(await fetchEnterprise()),
  })
  const sectors = useQuery({
    queryKey: ['sectors', 'list'],
    queryFn: async () => R.getOrThrow(await fetchSectors()),
    staleTime: 5 * 60_000,
  })

  if (enterprise.isLoading || !enterprise.data || sectors.isLoading || !sectors.data) {
    return <LoadingState />
  }

  return <MyEnterpriseForm enterprise={enterprise.data} sectors={sectors.data} />
}

interface FormProps {
  readonly enterprise: Enterprise
  readonly sectors: readonly Sector[]
}

const schema = z.object({
  name: z.string().min(1, 'Required').max(255, 'Max 255 characters'),
  address: z.string().min(1, 'Required').max(500, 'Max 500 characters'),
  riskGroup: z.enum(RISK_GROUPS),
  sectorId: z.string().uuid('Select a sector'),
})

type Values = z.infer<typeof schema>

const MyEnterpriseForm = ({ enterprise: e, sectors }: FormProps) => {
  const updateMutation = useUpdateMyEnterprise()

  const initialValues: Values = {
    name: e.name,
    address: e.address,
    riskGroup: coerceRiskGroup(e.riskGroup),
    sectorId: e.sectorId,
  }

  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: initialValues })

  useEffect(() => {
    form.reset(initialValues)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e.id, e.name, e.address, e.riskGroup, e.sectorId])

  const submitting = updateMutation.isPending

  const handle = form.handleSubmit(async (v) => {
    try {
      await updateMutation.mutateAsync({
        id: e.id,
        input: {
          name: v.name.trim(),
          address: v.address.trim(),
          riskGroup: v.riskGroup as RiskGroup,
          sectorId: v.sectorId as Id<'Sector'>,
        },
      })
    } catch (err) {
      mapServerErrorsToForm(err, form)
    }
  })

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Enterprise details</CardTitle>
          <CardDescription>
            Update the registered information for your enterprise. EDRPOU is permanent and set
            during registration.
          </CardDescription>
        </CardHeader>
        <CardContent>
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
              <div className="space-y-1">
                <Label>EDRPOU</Label>
                <Input value={e.edrpou} disabled />
              </div>
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address *</FormLabel>
                    <FormControl>
                      <Input maxLength={500} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="riskGroup"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Risk group *</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose…" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {RISK_GROUPS.map((rg) => (
                          <SelectItem key={rg} value={rg}>
                            {rg}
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
                name="sectorId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sector *</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose…" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {sectors.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.code} — {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={submitting || !form.formState.isDirty}>
                  Save
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Status</CardTitle>
          <CardDescription>Approval and registration metadata.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Status</span>
            <Badge variant={statusVariant(e.status)}>{e.status}</Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Approval decision at</span>
            <span>{e.approvalDecisionAt ? format(e.approvalDecisionAt, 'yyyy-MM-dd HH:mm') : '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Created</span>
            <span>{format(e.createdAt, 'yyyy-MM-dd HH:mm')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Updated</span>
            <span>{e.updatedAt ? format(e.updatedAt, 'yyyy-MM-dd HH:mm') : '—'}</span>
          </div>
          {e.status === 'Rejected' && e.rejectionReason ? (
            <Alert variant="destructive" className="mt-3">
              <AlertTitle>Rejection reason</AlertTitle>
              <AlertDescription>{e.rejectionReason}</AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
