import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { X } from 'lucide-react'
import { z } from 'zod'
import { useUseCase } from '@app/di/container'
import type { ComplianceEventType } from '@domain/compliance'
import { COMPLIANCE_EVENT_TYPE_LABELS } from '@domain/compliance'
import type { NotificationChannel, NotificationSubscription } from '@domain/notification'
import { Id } from '@domain/shared/id'
import { Result as R } from '@domain/shared/result'
import { mapServerErrorsToForm } from '@/shared/forms/server-errors'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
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
import { Label } from '@/shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { Switch } from '@/shared/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { InstallationPicker } from '@features/emission-sources/components/InstallationPicker'
import { useCreateNotificationSubscription } from '../hooks/useCreateNotificationSubscription'
import { useUpdateNotificationSubscription } from '../hooks/useUpdateNotificationSubscription'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly initial?: NotificationSubscription
}

const EVENT_TYPES = Object.keys(COMPLIANCE_EVENT_TYPE_LABELS) as ComplianceEventType[]

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const URL_RE = /^https?:\/\/.+/i
const WEBHOOK_SECRET_MIN = 16
const WEBHOOK_SECRET_MAX = 256
const SOURCES_PAGE_SIZE = 100

const schema = z
  .object({
    channel: z.enum(['Email', 'Webhook']),
    email: z.string(),
    webhookUrl: z.string(),
    webhookSecret: z.string(),
    eventTypes: z.array(z.string()),
    scope: z.enum(['all', 'specific']),
    emissionSourceIds: z.array(z.string()),
    isEnabled: z.boolean(),
    isEdit: z.boolean(),
    hasWebhookSecret: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.channel === 'Email') {
      if (!EMAIL_RE.test(v.email.trim()))
        ctx.addIssue({ path: ['email'], code: 'custom', message: 'Enter a valid email' })
    } else {
      if (!URL_RE.test(v.webhookUrl.trim()))
        ctx.addIssue({ path: ['webhookUrl'], code: 'custom', message: 'Must be a valid http(s) URL' })
      const len = v.webhookSecret.length
      const required = !(v.isEdit && len === 0)
      if (required && (len < WEBHOOK_SECRET_MIN || len > WEBHOOK_SECRET_MAX)) {
        ctx.addIssue({
          path: ['webhookSecret'],
          code: 'custom',
          message: `Secret must be ${WEBHOOK_SECRET_MIN}–${WEBHOOK_SECRET_MAX} characters`,
        })
      }
    }
    if (v.scope === 'specific' && v.emissionSourceIds.length === 0) {
      ctx.addIssue({
        path: ['emissionSourceIds'],
        code: 'custom',
        message: 'Pick at least one source, or switch to All sources',
      })
    }
  })

type Values = z.infer<typeof schema>

const empty: Values = {
  channel: 'Email',
  email: '',
  webhookUrl: '',
  webhookSecret: '',
  eventTypes: [],
  scope: 'all',
  emissionSourceIds: [],
  isEnabled: true,
  isEdit: false,
  hasWebhookSecret: false,
}

export const SubscriptionFormDialog = ({ open, onOpenChange, initial }: Props) => {
  const isEdit = initial !== undefined
  const createMutation = useCreateNotificationSubscription()
  const updateMutation = useUpdateNotificationSubscription()
  const fetchSources = useUseCase((c) => c.emissionSourceRepository.getPage)

  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: empty })

  // Cache of source ID → code for chip labels — populated as installation pages arrive.
  const [sourceCodes, setSourceCodes] = useState<ReadonlyMap<string, string>>(new Map())
  const [pickerSiteId, setPickerSiteId] = useState('')
  const [pickerInstallationId, setPickerInstallationId] = useState('')

  useEffect(() => {
    if (!open) return
    if (initial) {
      form.reset({
        channel: initial.channel,
        email: initial.email ?? '',
        webhookUrl: initial.webhookUrl ?? '',
        webhookSecret: '',
        eventTypes: [...initial.eventTypes],
        scope: initial.emissionSourceIds.length === 0 ? 'all' : 'specific',
        emissionSourceIds: [...initial.emissionSourceIds],
        isEnabled: initial.isEnabled,
        isEdit: true,
        hasWebhookSecret: initial.hasWebhookSecret,
      })
    } else {
      form.reset(empty)
    }
    setPickerSiteId('')
    setPickerInstallationId('')
    setSourceCodes(new Map())
  }, [open, initial, form])

  const channel = form.watch('channel') as NotificationChannel
  const scope = form.watch('scope')
  const selectedEvents = form.watch('eventTypes') as ComplianceEventType[]
  const selectedSources = form.watch('emissionSourceIds')

  const sourcesQuery = useQuery({
    queryKey: ['emission-sources', 'list', pickerInstallationId, 1, 'All', false],
    queryFn: async () =>
      R.getOrThrow(
        await fetchSources({
          installationId: Id<'Installation'>(pickerInstallationId),
          page: 1,
          pageSize: SOURCES_PAGE_SIZE,
          medium: undefined,
          includeDeleted: false,
        }),
      ),
    enabled: open && scope === 'specific' && pickerInstallationId !== '',
    staleTime: 60_000,
  })

  useEffect(() => {
    const items = sourcesQuery.data?.items
    if (!items || items.length === 0) return
    setSourceCodes((prev) => {
      const next = new Map(prev)
      for (const s of items) next.set(s.id, s.code)
      return next
    })
  }, [sourcesQuery.data])

  const toggleEvent = (t: ComplianceEventType) => {
    const set = new Set(form.getValues('eventTypes'))
    if (set.has(t)) set.delete(t)
    else set.add(t)
    form.setValue('eventTypes', Array.from(set), { shouldValidate: true })
  }

  const toggleSource = (id: string) => {
    const set = new Set(form.getValues('emissionSourceIds'))
    if (set.has(id)) set.delete(id)
    else set.add(id)
    form.setValue('emissionSourceIds', Array.from(set), { shouldValidate: true })
  }

  const removeSource = (id: string) => {
    const next = form.getValues('emissionSourceIds').filter((s) => s !== id)
    form.setValue('emissionSourceIds', next, { shouldValidate: true })
  }

  const submitting = createMutation.isPending || updateMutation.isPending

  const handle = form.handleSubmit(async (v) => {
    const eventTypes = v.eventTypes as ComplianceEventType[]
    const emissionSourceIds = (v.scope === 'specific' ? v.emissionSourceIds : []).map((id) =>
      Id<'EmissionSource'>(id),
    )
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({
          id: initial.id,
          input: {
            email: v.channel === 'Email' ? v.email.trim() : undefined,
            webhookUrl: v.channel === 'Webhook' ? v.webhookUrl.trim() : undefined,
            webhookSecret:
              v.channel === 'Webhook' && v.webhookSecret.length > 0 ? v.webhookSecret : undefined,
            eventTypes,
            emissionSourceIds,
            isEnabled: v.isEnabled,
          },
        })
      } else {
        await createMutation.mutateAsync({
          channel: v.channel,
          email: v.channel === 'Email' ? v.email.trim() : undefined,
          webhookUrl: v.channel === 'Webhook' ? v.webhookUrl.trim() : undefined,
          webhookSecret: v.channel === 'Webhook' ? v.webhookSecret : undefined,
          eventTypes,
          emissionSourceIds,
        })
      }
      onOpenChange(false)
    } catch (e) {
      mapServerErrorsToForm(e, form)
    }
  })

  const sourceLabel = (id: string) => sourceCodes.get(id) ?? `${id.slice(0, 8)}…`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit subscription' : 'New subscription'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Adjust delivery target and filters for this alert subscription.'
              : 'Subscribe to compliance event alerts via email or webhook.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={handle} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="channel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Channel</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange} disabled={isEdit}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Email">Email</SelectItem>
                        <SelectItem value="Webhook">Webhook</SelectItem>
                      </SelectContent>
                    </Select>
                    {isEdit ? (
                      <p className="text-xs text-muted-foreground">Channel can't be changed after creation.</p>
                    ) : null}
                    <FormMessage />
                  </FormItem>
                )}
              />
              {channel === 'Email' ? (
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email *</FormLabel>
                      <FormControl>
                        <Input type="email" maxLength={320} placeholder="alerts@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : (
                <FormField
                  control={form.control}
                  name="webhookUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Webhook URL *</FormLabel>
                      <FormControl>
                        <Input type="url" maxLength={2048} placeholder="https://example.com/hooks/eco" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            {channel === 'Webhook' ? (
              <FormField
                control={form.control}
                name="webhookSecret"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Webhook secret {isEdit ? '' : '*'}</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        maxLength={WEBHOOK_SECRET_MAX}
                        placeholder={
                          isEdit
                            ? 'Leave blank to keep current'
                            : `${WEBHOOK_SECRET_MIN}–${WEBHOOK_SECRET_MAX} characters`
                        }
                        {...field}
                      />
                    </FormControl>
                    {isEdit && initial?.hasWebhookSecret ? (
                      <p className="text-xs text-muted-foreground">Secret stored. Leave blank to keep it.</p>
                    ) : null}
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : null}

            <div className="space-y-2">
              <Label>Event types</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-md border p-3">
                {EVENT_TYPES.map((t) => (
                  <label key={t} className="flex items-center gap-2 cursor-pointer text-sm">
                    <Checkbox
                      checked={selectedEvents.includes(t)}
                      onCheckedChange={() => toggleEvent(t)}
                    />
                    <span>{COMPLIANCE_EVENT_TYPE_LABELS[t]}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                {selectedEvents.length === 0
                  ? 'No events selected — you will be notified about all event types.'
                  : `${selectedEvents.length} event type${selectedEvents.length === 1 ? '' : 's'} selected.`}
              </p>
            </div>

            <div className="space-y-2">
              <Label>Emission sources</Label>
              <Controller
                control={form.control}
                name="scope"
                render={({ field }) => (
                  <Tabs value={field.value} onValueChange={field.onChange}>
                    <TabsList>
                      <TabsTrigger value="all">All sources</TabsTrigger>
                      <TabsTrigger value="specific">Specific sources</TabsTrigger>
                    </TabsList>
                    <TabsContent value="all" className="text-xs text-muted-foreground">
                      You will be notified about events from every emission source you can see.
                    </TabsContent>
                    <TabsContent value="specific" className="space-y-3">
                      <InstallationPicker
                        siteId={pickerSiteId}
                        installationId={pickerInstallationId}
                        onSiteChange={(s) => {
                          setPickerSiteId(s)
                          setPickerInstallationId('')
                        }}
                        onInstallationChange={setPickerInstallationId}
                      />
                      {pickerInstallationId === '' ? (
                        <p className="text-xs text-muted-foreground">
                          Pick a site and installation to list its sources.
                        </p>
                      ) : sourcesQuery.isLoading ? (
                        <p className="text-xs text-muted-foreground">Loading sources…</p>
                      ) : (sourcesQuery.data?.items.length ?? 0) === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          No emission sources in this installation.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-md border p-3 max-h-64 overflow-y-auto">
                          {sourcesQuery.data?.items.map((s) => (
                            <label key={s.id} className="flex items-center gap-2 cursor-pointer text-sm">
                              <Checkbox
                                checked={selectedSources.includes(s.id)}
                                onCheckedChange={() => toggleSource(s.id)}
                              />
                              <span className="font-mono text-xs">{s.code}</span>
                              <Badge variant={s.medium === 'Air' ? 'default' : 'secondary'} className="ml-auto">
                                {s.medium}
                              </Badge>
                            </label>
                          ))}
                        </div>
                      )}

                      {selectedSources.length > 0 ? (
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground">
                            {selectedSources.length} source{selectedSources.length === 1 ? '' : 's'} selected:
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {selectedSources.map((id) => (
                              <Badge key={id} variant="outline" className="font-mono text-xs gap-1">
                                {sourceLabel(id)}
                                <button
                                  type="button"
                                  onClick={() => removeSource(id)}
                                  className="hover:text-destructive"
                                  aria-label="Remove source"
                                >
                                  <X className="size-3" />
                                </button>
                              </Badge>
                            ))}
                          </div>
                        </div>
                      ) : null}
                      {form.formState.errors.emissionSourceIds ? (
                        <p className="text-xs text-destructive">
                          {form.formState.errors.emissionSourceIds.message}
                        </p>
                      ) : null}
                    </TabsContent>
                  </Tabs>
                )}
              />
            </div>

            {isEdit ? (
              <FormField
                control={form.control}
                name="isEnabled"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                    <FormLabel className="cursor-pointer font-normal">Enabled</FormLabel>
                  </FormItem>
                )}
              />
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {isEdit ? 'Save' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
