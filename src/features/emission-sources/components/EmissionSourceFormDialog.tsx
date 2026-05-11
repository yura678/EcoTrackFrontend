import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { Id } from '@domain/shared'
import type { EmissionMedium, EmissionSource } from '@domain/emission-source'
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
import { Label } from '@/shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { LocationPicker } from '@/shared/map/LocationPicker'
import { useCreateAirEmissionSource } from '../hooks/useCreateAirEmissionSource'
import { useCreateWaterEmissionSource } from '../hooks/useCreateWaterEmissionSource'
import { useUpdateAirEmissionSource } from '../hooks/useUpdateAirEmissionSource'
import { useUpdateWaterEmissionSource } from '../hooks/useUpdateWaterEmissionSource'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly installationId?: Id<'Installation'>
  readonly initial?: EmissionSource
}

const requiredPositiveNumberString = (label: string) =>
  z.string().refine((v) => v !== '' && Number.isFinite(Number(v)) && Number(v) > 0, {
    message: `${label} must be a positive number`,
  })

const schema = z
  .object({
    medium: z.enum(['Air', 'Water']),
    code: z.string().min(1, 'Required').max(50, 'Max 50 characters'),
    lat: z.string().refine((v) => v !== '' && Number.isFinite(Number(v)), { message: 'Required' }),
    lng: z.string().refine((v) => v !== '' && Number.isFinite(Number(v)), { message: 'Required' }),
    designFlowRate: requiredPositiveNumberString('Design flow rate'),
    stackHeightMeters: z.string(),
    stackDiameterMeters: z.string(),
    receiver: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.lat !== '' && Number.isFinite(Number(v.lat))) {
      const lat = Number(v.lat)
      if (lat < -90 || lat > 90) ctx.addIssue({ path: ['lat'], code: 'custom', message: 'Between -90 and 90' })
    }
    if (v.lng !== '' && Number.isFinite(Number(v.lng))) {
      const lng = Number(v.lng)
      if (lng < -180 || lng > 180)
        ctx.addIssue({ path: ['lng'], code: 'custom', message: 'Between -180 and 180' })
    }
    if (v.medium === 'Air') {
      if (!(v.stackHeightMeters !== '' && Number.isFinite(Number(v.stackHeightMeters)) && Number(v.stackHeightMeters) > 0)) {
        ctx.addIssue({ path: ['stackHeightMeters'], code: 'custom', message: 'Stack height must be a positive number' })
      }
      if (!(v.stackDiameterMeters !== '' && Number.isFinite(Number(v.stackDiameterMeters)) && Number(v.stackDiameterMeters) > 0)) {
        ctx.addIssue({ path: ['stackDiameterMeters'], code: 'custom', message: 'Stack diameter must be a positive number' })
      }
    } else if (v.medium === 'Water') {
      if (v.receiver.trim() === '') {
        ctx.addIssue({ path: ['receiver'], code: 'custom', message: 'Required' })
      }
    }
  })

type Values = z.infer<typeof schema>

const empty: Values = {
  medium: 'Air',
  code: '',
  lat: '',
  lng: '',
  designFlowRate: '',
  stackHeightMeters: '',
  stackDiameterMeters: '',
  receiver: '',
}

const valuesFor = (s: EmissionSource | undefined): Values =>
  s
    ? {
        medium: s.medium,
        code: s.code,
        lat: s.coords ? String(s.coords.lat) : '',
        lng: s.coords ? String(s.coords.lng) : '',
        designFlowRate: String(s.designFlowRate),
        stackHeightMeters: s.medium === 'Air' ? String(s.stackHeightMeters) : '',
        stackDiameterMeters: s.medium === 'Air' ? String(s.stackDiameterMeters) : '',
        receiver: s.medium === 'Water' ? s.receiver : '',
      }
    : empty

export const EmissionSourceFormDialog = ({ open, onOpenChange, installationId, initial }: Props) => {
  const isEdit = initial !== undefined
  const createAir = useCreateAirEmissionSource()
  const createWater = useCreateWaterEmissionSource()
  const updateAir = useUpdateAirEmissionSource()
  const updateWater = useUpdateWaterEmissionSource()

  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: empty })

  useEffect(() => {
    if (!open) return
    form.reset(valuesFor(initial))
  }, [open, initial, form])

  const medium = form.watch('medium') as EmissionMedium
  const lat = form.watch('lat')
  const lng = form.watch('lng')
  const latNum = Number(lat)
  const lngNum = Number(lng)
  const coordsForMap =
    lat !== '' && lng !== '' && Number.isFinite(latNum) && Number.isFinite(lngNum)
      ? { lat: latNum, lng: lngNum }
      : null

  const submitting =
    createAir.isPending || createWater.isPending || updateAir.isPending || updateWater.isPending

  const handle = form.handleSubmit(async (v) => {
    const base = {
      code: v.code.trim(),
      lat: Number(v.lat),
      lng: Number(v.lng),
      designFlowRate: Number(v.designFlowRate),
    }
    try {
      if (v.medium === 'Air') {
        const input = {
          ...base,
          stackHeightMeters: Number(v.stackHeightMeters),
          stackDiameterMeters: Number(v.stackDiameterMeters),
        }
        if (isEdit) {
          await updateAir.mutateAsync({ id: initial.id, input })
        } else {
          if (!installationId) return
          await createAir.mutateAsync({ installationId, input })
        }
      } else {
        const input = { ...base, receiver: v.receiver.trim() }
        if (isEdit) {
          await updateWater.mutateAsync({ id: initial.id, input })
        } else {
          if (!installationId) return
          await createWater.mutateAsync({ installationId, input })
        }
      }
      onOpenChange(false)
    } catch (e) {
      mapServerErrorsToForm(e, form)
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit emission source' : 'New emission source'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update the source details. The medium (Air/Water) cannot be changed after creation.'
              : 'Add an emission outlet for the selected installation.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={handle} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="medium"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Medium *</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange} disabled={isEdit}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Air">Air</SelectItem>
                      <SelectItem value="Water">Water</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Code *</FormLabel>
                  <FormControl>
                    <Input maxLength={50} placeholder="e.g. STACK-01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lat"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Latitude *</FormLabel>
                  <FormControl>
                    <Input type="number" step="any" min={-90} max={90} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lng"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Longitude *</FormLabel>
                  <FormControl>
                    <Input type="number" step="any" min={-180} max={180} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="designFlowRate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Design flow rate *</FormLabel>
                  <FormControl>
                    <Input type="number" step="any" min={0} placeholder="m³/s" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {medium === 'Air' ? (
              <>
                <FormField
                  control={form.control}
                  name="stackHeightMeters"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Stack height (m) *</FormLabel>
                      <FormControl>
                        <Input type="number" step="any" min={0} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="stackDiameterMeters"
                  render={({ field }) => (
                    <FormItem className="md:col-start-1">
                      <FormLabel>Stack diameter (m) *</FormLabel>
                      <FormControl>
                        <Input type="number" step="any" min={0} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            ) : (
              <FormField
                control={form.control}
                name="receiver"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Receiving water body *</FormLabel>
                    <FormControl>
                      <Input maxLength={255} placeholder="e.g. Dnipro river" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <div className="md:col-span-2 space-y-1">
              <Label>Location (click on the map to set)</Label>
              <LocationPicker
                value={coordsForMap}
                onChange={(next) => {
                  if (next === null) {
                    form.setValue('lat', '', { shouldValidate: true })
                    form.setValue('lng', '', { shouldValidate: true })
                  } else {
                    form.setValue('lat', next.lat.toFixed(6), { shouldValidate: true })
                    form.setValue('lng', next.lng.toFixed(6), { shouldValidate: true })
                  }
                }}
                height={240}
              />
            </div>
            <DialogFooter className="md:col-span-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting || (!isEdit && !installationId)}>
                {isEdit ? 'Save' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
