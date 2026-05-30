import { useCallback, useEffect, useRef, useState } from 'react'
import { format } from 'date-fns'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { Button } from '@/shared/ui/button'

const STEPS = 24
const PLAY_INTERVAL_MS = 800

export interface TimeWindow {
  readonly from: Date
  readonly to: Date
}

interface Props {
  readonly from: Date
  readonly to: Date
  readonly value: TimeWindow | null
  readonly onChange: (window: TimeWindow | null) => void
}

const windowAtStep = (
  fromMs: number,
  bucketMs: number,
  step: number,
): TimeWindow => {
  const mid = fromMs + bucketMs * (step + 0.5)
  return {
    from: new Date(mid - bucketMs / 2),
    to: new Date(mid + bucketMs / 2),
  }
}

export const HeatmapTimeSlider = ({ from, to, value, onChange }: Props) => {
  const fromMs = from.getTime()
  const toMs = to.getTime()
  const bucketMs = (toMs - fromMs) / STEPS
  const totalMs = toMs - fromMs

  const currentStep =
    value === null
      ? null
      : Math.max(0, Math.min(STEPS - 1, Math.floor((value.from.getTime() + bucketMs / 2 - fromMs) / bucketMs)))

  const [playing, setPlaying] = useState(false)
  const stepRef = useRef<number | null>(currentStep)
  useEffect(() => {
    stepRef.current = currentStep
  })

  const stepTo = useCallback(
    (next: number | null) => {
      if (next === null) {
        onChange(null)
      } else {
        onChange(windowAtStep(fromMs, bucketMs, next))
      }
    },
    [fromMs, bucketMs, onChange],
  )

  // Auto-advance via interval. Reads the latest step through a ref to avoid resubscribing
  // on every step change (which would reset the interval and feel jittery).
  useEffect(() => {
    if (!playing || totalMs <= 0) return
    const id = setInterval(() => {
      const prev = stepRef.current
      const next = prev === null ? 0 : (prev + 1) % STEPS
      stepTo(next)
    }, PLAY_INTERVAL_MS)
    return () => clearInterval(id)
  }, [playing, totalMs, stepTo])

  if (totalMs <= 0) return null

  const labelLeft = format(from, 'MMM d, HH:mm')
  const labelRight = format(to, 'MMM d, HH:mm')
  const labelMid = value ? format(new Date((value.from.getTime() + value.to.getTime()) / 2), 'MMM d, HH:mm') : null

  return (
    <div className="flex items-center gap-3 p-2 rounded-md border bg-card mt-3">
      <Button
        type="button"
        size="sm"
        variant={playing ? 'secondary' : 'outline'}
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? 'Pause' : 'Play'}
      >
        {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => {
          setPlaying(false)
          stepTo(null)
        }}
        disabled={value === null}
        aria-label="Reset to full range"
        title="Show full range"
      >
        <RotateCcw className="size-4" />
      </Button>
      <div className="flex-1 flex flex-col gap-1">
        <input
          type="range"
          min={0}
          max={STEPS - 1}
          step={1}
          value={currentStep ?? 0}
          onChange={(e) => {
            setPlaying(false)
            stepTo(Number(e.target.value))
          }}
          className="w-full accent-primary"
        />
        <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
          <span>{labelLeft}</span>
          <span className="font-medium">{labelMid ?? 'Full range'}</span>
          <span>{labelRight}</span>
        </div>
      </div>
    </div>
  )
}
