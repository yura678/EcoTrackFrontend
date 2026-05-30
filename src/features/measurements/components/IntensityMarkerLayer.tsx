import { CircleMarker, Popup } from 'react-leaflet'
import { Link } from 'react-router-dom'
import type { HeatmapPoint } from '@domain/measurement'
import type { MeasureUnit } from '@domain/emission-source/measure-unit'

interface Props {
  readonly points: readonly HeatmapPoint[]
  readonly measureUnits: readonly MeasureUnit[]
}

// Transparent hit-zones over the canvas heat layer — leaflet.heat draws on canvas and
// does not deliver pointer events, so this parallel SVG layer gives points a clickable
// surface without disturbing the heat visuals.
export const IntensityMarkerLayer = ({ points, measureUnits }: Props) => (
  <>
    {points.map((p) => {
      const unit = measureUnits.find((u) => u.id === p.unitId)?.symbol
      const quality =
        p.totalPointsCount > 0
          ? Math.round((p.validPointsCount / p.totalPointsCount) * 100)
          : null
      return (
        <CircleMarker
          key={p.emissionSourceId}
          center={[p.coords.lat, p.coords.lng]}
          radius={10}
          pathOptions={{ fillOpacity: 0, opacity: 0, weight: 0 }}
        >
          <Popup>
            <div className="space-y-1 text-sm">
              <div className="font-semibold">Emission source</div>
              <div>
                Value: <strong>{p.value.toFixed(2)}</strong>
                {unit ? ` ${unit}` : ''}
              </div>
              <div className="text-xs text-muted-foreground">
                {p.validPointsCount}/{p.totalPointsCount} valid
                {quality !== null ? ` (${quality}%)` : ''}
              </div>
              <Link
                to={`/emission-sources/${p.emissionSourceId}`}
                className="text-primary hover:underline text-xs"
              >
                View details →
              </Link>
            </div>
          </Popup>
        </CircleMarker>
      )
    })}
  </>
)
