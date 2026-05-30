import { CircleMarker, Popup } from 'react-leaflet'
import type { ComplianceHeatmapPoint } from '@domain/compliance'
import { severityLabel, severityToColor } from '@/shared/lib/severity-to-color'

interface Props {
  readonly points: readonly ComplianceHeatmapPoint[]
  readonly onMarkerClick?: (point: ComplianceHeatmapPoint) => void
}

const radiusFor = (p: ComplianceHeatmapPoint): number => {
  if (p.severity === 'exceedance') return 12
  if (p.severity === 'warning') return 10
  if (p.severity === 'green') return 8
  return 6
}

export const ComplianceMarkerLayer = ({ points, onMarkerClick }: Props) => (
  <>
    {points.map((p) => {
      const color = severityToColor(p.severity)
      return (
        <CircleMarker
          key={p.emissionSourceId}
          center={[p.coords.lat, p.coords.lng]}
          radius={radiusFor(p)}
          pathOptions={{
            color,
            fillColor: color,
            fillOpacity: 0.6,
            weight: 2,
          }}
          eventHandlers={onMarkerClick ? { click: () => onMarkerClick(p) } : undefined}
        >
          <Popup>
            <div className="space-y-1 text-sm">
              <div className="font-semibold">{p.emissionSourceCode}</div>
              <div className="text-xs text-muted-foreground">{p.installationName}</div>
              <div>
                Status:{' '}
                <span style={{ color }} className="font-medium">
                  {severityLabel(p.severity)}
                </span>
              </div>
              {p.currentValue !== null && p.limit ? (
                <div>
                  Current: <strong>{p.currentValue.toFixed(2)}</strong> {p.limit.unitSymbol} / limit{' '}
                  {p.limit.value.toFixed(2)} {p.limit.unitSymbol}
                </div>
              ) : p.currentValue !== null ? (
                <div>
                  Current: <strong>{p.currentValue.toFixed(2)}</strong>
                </div>
              ) : null}
              {p.openEventCount > 0 ? <div>Open events: {p.openEventCount}</div> : null}
            </div>
          </Popup>
        </CircleMarker>
      )
    })}
  </>
)
