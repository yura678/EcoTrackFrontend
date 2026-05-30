import 'leaflet/dist/leaflet.css'
import { useEffect, type ReactNode } from 'react'
import type { LatLngBoundsExpression } from 'leaflet'
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { useTheme } from 'next-themes'
import type { Coordinates } from '@domain/shared'
import type { HeatmapBoundingBox } from '@application/measurement/ports/MeasurementRepository'

export interface ViewportState {
  readonly bbox: HeatmapBoundingBox
  readonly zoom: number
}

interface Props {
  readonly center: Coordinates
  readonly zoom: number
  readonly children: ReactNode
  readonly bounds?: LatLngBoundsExpression
  readonly height?: number | string
  readonly onViewportChange?: (viewport: ViewportState) => void
}

const TILE_LIGHT = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILE_DARK = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png'
const ATTRIB_LIGHT =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const ATTRIB_DARK =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'

const FitBounds = ({ bounds }: { bounds: LatLngBoundsExpression }) => {
  const map = useMap()
  useEffect(() => {
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 })
  }, [map, bounds])
  return null
}

const ViewportTracker = ({ onChange }: { onChange: (v: ViewportState) => void }) => {
  const map = useMapEvents({
    moveend: () => {
      const b = map.getBounds()
      onChange({
        bbox: {
          minLng: b.getWest(),
          minLat: b.getSouth(),
          maxLng: b.getEast(),
          maxLat: b.getNorth(),
        },
        zoom: map.getZoom(),
      })
    },
  })
  return null
}

export const HeatmapMap = ({
  center,
  zoom,
  children,
  bounds,
  height = 600,
  onViewportChange,
}: Props) => {
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'
  const tileUrl = isDark ? TILE_DARK : TILE_LIGHT
  const attribution = isDark ? ATTRIB_DARK : ATTRIB_LIGHT

  return (
    <div className="rounded-lg overflow-hidden border isolate relative z-0" style={{ height }}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom
      >
        {/* key forces TileLayer to remount when the user toggles theme — react-leaflet does
            not propagate url/attribution prop changes to an existing layer. */}
        <TileLayer key={tileUrl} attribution={attribution} url={tileUrl} />
        {bounds ? <FitBounds bounds={bounds} /> : null}
        {onViewportChange ? <ViewportTracker onChange={onViewportChange} /> : null}
        {children}
      </MapContainer>
    </div>
  )
}
