import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { Site } from '@domain/enterprise'
import { useActiveEnterpriseId } from '@stores/session.store'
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
import { LocationPicker } from '@/shared/map/LocationPicker'
import { useCreateSite } from '../hooks/useCreateSite'
import { useUpdateSite } from '../hooks/useUpdateSite'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly initial?: Site
}

const siteSchema = z
  .object({
    name: z.string().min(1, 'Required').max(255, 'Max 255 characters'),
    address: z.string().min(1, 'Required').max(500, 'Max 500 characters'),
    lat: z.string(),
    lng: z.string(),
    elevation: z.string(),
    sanitaryZoneRadiusMeters: z.string(),
  })
  .superRefine((v, ctx) => {
    const checkNumber = (raw: string, path: 'lat' | 'lng' | 'elevation' | 'sanitaryZoneRadiusMeters') => {
      if (raw === '') return
      const n = Number(raw)
      if (!Number.isFinite(n)) ctx.addIssue({ path: [path], code: 'custom', message: 'Must be a number' })
    }
    checkNumber(v.lat, 'lat')
    checkNumber(v.lng, 'lng')
    checkNumber(v.elevation, 'elevation')
    checkNumber(v.sanitaryZoneRadiusMeters, 'sanitaryZoneRadiusMeters')

    if (v.lat !== '' && Number.isFinite(Number(v.lat))) {
      const lat = Number(v.lat)
      if (lat < -90 || lat > 90)
        ctx.addIssue({ path: ['lat'], code: 'custom', message: 'Latitude must be between -90 and 90' })
    }
    if (v.lng !== '' && Number.isFinite(Number(v.lng))) {
      const lng = Number(v.lng)
      if (lng < -180 || lng > 180)
        ctx.addIssue({ path: ['lng'], code: 'custom', message: 'Longitude must be between -180 and 180' })
    }
    const oneSet = (v.lat === '') !== (v.lng === '')
    if (oneSet) {
      ctx.addIssue({
        path: ['lat'],
        code: 'custom',
        message: 'Latitude and longitude must both be set or both empty.',
      })
    }
    if (v.sanitaryZoneRadiusMeters !== '' && Number.isFinite(Number(v.sanitaryZoneRadiusMeters))) {
      const r = Number(v.sanitaryZoneRadiusMeters)
      if (r < 1)
        ctx.addIssue({
          path: ['sanitaryZoneRadiusMeters'],
          code: 'custom',
          message: 'Must be at least 1',
        })
    }
  })

type SiteFormValues = z.infer<typeof siteSchema>

const numOrUndef = (raw: string): number | undefined =>
  raw === '' ? undefined : Number(raw)

const emptyValues: SiteFormValues = {
  name: '',
  address: '',
  lat: '',
  lng: '',
  elevation: '',
  sanitaryZoneRadiusMeters: '',
}

const valuesFor = (site: Site | undefined): SiteFormValues =>
  site
    ? {
        name: site.name,
        address: site.address,
        lat: site.coords ? String(site.coords.lat) : '',
        lng: site.coords ? String(site.coords.lng) : '',
        elevation: site.elevation != null ? String(site.elevation) : '',
        sanitaryZoneRadiusMeters:
          site.sanitaryZoneRadiusMeters != null ? String(site.sanitaryZoneRadiusMeters) : '',
      }
    : emptyValues

export const SiteFormDialog = ({ open, onOpenChange, initial }: Props) => {
  const isEdit = initial !== undefined
  const activeEnterpriseId = useActiveEnterpriseId()
  const createMutation = useCreateSite()
  const updateMutation = useUpdateSite()

  const form = useForm<SiteFormValues>({
    resolver: zodResolver(siteSchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(valuesFor(initial))
  }, [open, initial, form])

  const lat = form.watch('lat')
  const lng = form.watch('lng')
  const sanitaryWatch = form.watch('sanitaryZoneRadiusMeters')
  const latNum = numOrUndef(lat)
  const lngNum = numOrUndef(lng)
  const sanitaryNum = numOrUndef(sanitaryWatch)
  const coordsForMap =
    latNum !== undefined && lngNum !== undefined && Number.isFinite(latNum) && Number.isFinite(lngNum)
      ? { lat: latNum, lng: lngNum }
      : null

  const submitting = createMutation.isPending || updateMutation.isPending

  const handle = form.handleSubmit(async (v) => {
    const payload = {
      name: v.name.trim(),
      address: v.address.trim(),
      lat: numOrUndef(v.lat),
      lng: numOrUndef(v.lng),
      elevation: numOrUndef(v.elevation),
      sanitaryZoneRadiusMeters: numOrUndef(v.sanitaryZoneRadiusMeters),
    }
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({
          id: initial.id,
          input: { ...payload, enterpriseId: initial.enterpriseId },
        })
      } else {
        if (!activeEnterpriseId) return
        await createMutation.mutateAsync({ ...payload, enterpriseId: activeEnterpriseId })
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
          <DialogTitle>{isEdit ? 'Edit site' : 'New site'}</DialogTitle>
          <DialogDescription>
            {isEdit ? 'Update site details.' : 'Create a new industrial site in your enterprise.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={handle} className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
              name="lat"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Latitude</FormLabel>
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
                  <FormLabel>Longitude</FormLabel>
                  <FormControl>
                    <Input type="number" step="any" min={-180} max={180} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="elevation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Elevation (m)</FormLabel>
                  <FormControl>
                    <Input type="number" step="any" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sanitaryZoneRadiusMeters"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sanitary zone radius (m)</FormLabel>
                  <FormControl>
                    <Input type="number" min={1} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="md:col-span-2 space-y-1">
              <Label>Location (click to set)</Label>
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
                sanitaryZoneRadiusMeters={sanitaryNum ?? null}
                height={220}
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
              <Button type="submit" disabled={submitting || (!isEdit && !activeEnterpriseId)}>
                {isEdit ? 'Save' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
