// Reset-on-open setState pattern — event-driven, not a cascading render.
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { Id } from '@domain/shared'
import type { DevicePollutantCapability } from '@domain/monitoring'
import { MEASURE_UNIT_DIMENSION_LABELS } from '@domain/emission-source'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import { useCreateDevicePollutantCapability } from '../hooks/useCreateDevicePollutantCapability'
import { useUpdateDevicePollutantCapability } from '../hooks/useUpdateDevicePollutantCapability'

interface Props {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly deviceId: Id<'MonitoringDevice'>
  readonly initial?: DevicePollutantCapability
}

const parseOptionalNumber = (raw: string): number | undefined => {
  if (raw === '') return undefined
  const n = Number(raw)
  return Number.isFinite(n) ? n : undefined
}

export const DevicePollutantCapabilityFormDialog = ({
  open,
  onOpenChange,
  deviceId,
  initial,
}: Props) => {
  const isEdit = initial !== undefined
  const createMutation = useCreateDevicePollutantCapability()
  const updateMutation = useUpdateDevicePollutantCapability()

  const fetchPollutants = useUseCase((c) => c.pollutantRepository.listAll)
  const fetchUnits = useUseCase((c) => c.measureUnitRepository.listAll)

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

  const [pollutantId, setPollutantId] = useState<string>('')
  const [rangeUnitId, setRangeUnitId] = useState<string>('')
  const [rangeMin, setRangeMin] = useState('')
  const [rangeMax, setRangeMax] = useState('')
  const [accuracyClass, setAccuracyClass] = useState('')
  const [expectedIntervalMinutes, setExpectedIntervalMinutes] = useState('1')

  useEffect(() => {
    if (!open) return
    setPollutantId(initial?.pollutantId ?? '')
    setRangeUnitId(initial?.rangeUnitId ?? '')
    setRangeMin(initial ? String(initial.rangeMin) : '')
    setRangeMax(initial ? String(initial.rangeMax) : '')
    setAccuracyClass(initial?.accuracyClass ?? '')
    setExpectedIntervalMinutes(initial ? String(initial.expectedIntervalMinutes) : '1')
  }, [open, initial])

  const rangeMinNum = parseOptionalNumber(rangeMin)
  const rangeMaxNum = parseOptionalNumber(rangeMax)
  const intervalNum = parseOptionalNumber(expectedIntervalMinutes)

  const submitting = createMutation.isPending || updateMutation.isPending

  const validationError = useMemo<string | null>(() => {
    if (!isEdit && !pollutantId) return 'Pollutant is required.'
    if (!rangeUnitId) return 'Range unit is required.'
    if (rangeMinNum === undefined) return 'Range min is required.'
    if (rangeMaxNum === undefined) return 'Range max is required.'
    if (rangeMaxNum <= rangeMinNum) return 'Range max must be greater than range min.'
    if (intervalNum === undefined || intervalNum < 1) {
      return 'Expected interval must be at least 1 minute.'
    }
    if (accuracyClass.length > 50) return 'Accuracy class must be 50 characters or less.'
    return null
  }, [isEdit, pollutantId, rangeUnitId, rangeMinNum, rangeMaxNum, intervalNum, accuracyClass])

  const disabled = validationError !== null || submitting

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (
      disabled ||
      rangeMinNum === undefined ||
      rangeMaxNum === undefined ||
      intervalNum === undefined ||
      !rangeUnitId
    ) {
      return
    }

    const trimmedAccuracy = accuracyClass.trim()
    const sharedFields = {
      rangeMin: rangeMinNum,
      rangeMax: rangeMaxNum,
      rangeUnitId: rangeUnitId as Id<'MeasureUnit'>,
      accuracyClass: trimmedAccuracy ? trimmedAccuracy : undefined,
      expectedIntervalMinutes: intervalNum,
    }

    try {
      if (isEdit) {
        await updateMutation.mutateAsync({
          id: initial.id,
          deviceId,
          input: sharedFields,
        })
      } else {
        if (!pollutantId) return
        await createMutation.mutateAsync({
          deviceId,
          input: {
            pollutantId: pollutantId as Id<'Pollutant'>,
            ...sharedFields,
          },
        })
      }
      onOpenChange(false)
    } catch {
      // toast surfaced by mutation hook; keep dialog open for retry.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit capability' : 'Add capability'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update range, accuracy, or interval. Pollutant is fixed after creation.'
              : 'Declare which pollutant this device can measure, with its range and accuracy.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1 md:col-span-2">
            <Label htmlFor="cap-pollutant">Pollutant *</Label>
            <Select value={pollutantId} onValueChange={setPollutantId} disabled={isEdit}>
              <SelectTrigger id="cap-pollutant">
                <SelectValue placeholder={pollutants.isLoading ? 'Loading…' : 'Choose…'} />
              </SelectTrigger>
              <SelectContent>
                {(pollutants.data ?? []).map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="cap-range-min">Range min *</Label>
            <Input
              id="cap-range-min"
              type="number"
              step="any"
              value={rangeMin}
              onChange={(e) => setRangeMin(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="cap-range-max">Range max *</Label>
            <Input
              id="cap-range-max"
              type="number"
              step="any"
              value={rangeMax}
              onChange={(e) => setRangeMax(e.target.value)}
            />
          </div>
          <div className="space-y-1 md:col-span-2">
            <Label htmlFor="cap-unit">Range unit *</Label>
            <Select value={rangeUnitId} onValueChange={setRangeUnitId}>
              <SelectTrigger id="cap-unit">
                <SelectValue placeholder={units.isLoading ? 'Loading…' : 'Choose…'} />
              </SelectTrigger>
              <SelectContent>
                {(units.data ?? []).map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.symbol} — {MEASURE_UNIT_DIMENSION_LABELS[u.dimension]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="cap-accuracy">Accuracy class</Label>
            <Input
              id="cap-accuracy"
              value={accuracyClass}
              onChange={(e) => setAccuracyClass(e.target.value)}
              maxLength={50}
              placeholder="e.g. 1.0, A, EPA Method 6C"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="cap-interval">Expected interval (min) *</Label>
            <Input
              id="cap-interval"
              type="number"
              min={1}
              step={1}
              value={expectedIntervalMinutes}
              onChange={(e) => setExpectedIntervalMinutes(e.target.value)}
            />
          </div>

          {validationError ? (
            <p className="text-xs text-destructive md:col-span-2">{validationError}</p>
          ) : null}

          <DialogFooter className="md:col-span-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={disabled}>
              {isEdit ? 'Save' : 'Add'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
