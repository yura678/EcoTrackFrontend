import { Card, CardContent } from '@/shared/ui/card'
import type { SeverityLevel } from '@domain/compliance'
import { severityLabel, severityToColor } from '@/shared/lib/severity-to-color'
import { VIRIDIS_CSS_GRADIENT } from '@/shared/lib/heatmap-gradient'

interface Props {
  readonly mode: 'intensity' | 'severity'
  readonly intensityTicks?: {
    readonly low: string
    readonly mid: string
    readonly high: string
    readonly unit?: string
  }
}

const LEVELS: readonly SeverityLevel[] = ['green', 'warning', 'exceedance', 'unknown']

export const HeatmapLegend = ({ mode, intensityTicks }: Props) => (
  <Card>
    <CardContent className="p-3 space-y-2 text-xs">
      {mode === 'intensity' ? (
        <>
          <div className="font-medium">
            Intensity{intensityTicks?.unit ? `, ${intensityTicks.unit}` : ''}
          </div>
          <div className="h-2 w-full rounded" style={{ background: VIRIDIS_CSS_GRADIENT }} />
          <div className="flex justify-between text-muted-foreground tabular-nums">
            <span>{intensityTicks?.low ?? 'Low'}</span>
            <span>{intensityTicks?.mid ?? ''}</span>
            <span>{intensityTicks?.high ?? 'High'}</span>
          </div>
        </>
      ) : (
        <>
          <div className="font-medium">Severity</div>
          {LEVELS.map((lvl) => (
            <div key={lvl} className="flex items-center gap-2">
              <span
                className="inline-block size-3 rounded-full border"
                style={{ background: severityToColor(lvl) }}
                aria-hidden
              />
              <span>{severityLabel(lvl)}</span>
            </div>
          ))}
        </>
      )}
    </CardContent>
  </Card>
)
