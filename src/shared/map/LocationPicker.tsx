import 'leaflet/dist/leaflet.css'
import { useEffect } from 'react'
import L from 'leaflet'
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import type { Coordinates } from '@domain/shared'

// Leaflet ships default marker icons via image URLs that webpack/vite can't always resolve.
// Re-pointing the default icon to the CDN copies avoids "marker icon broken" in production
// builds; this mirrors what HeatmapMap implicitly relies on too.
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})
L.Marker.prototype.options.icon = DefaultIcon

const UKRAINE_CENTER: Coordinates = { lat: 49, lng: 31 }
const UKRAINE_ZOOM = 5
const POINT_ZOOM = 13

interface Props {
  readonly value: Coordinates | null
  readonly onChange?: (next: Coordinates | null) => void
  readonly sanitaryZoneRadiusMeters?: number | null
  readonly height?: number
}

const ClickHandler = ({ onChange }: { onChange: (c: Coordinates) => void }) => {
  useMapEvents({
    click(e) {
      onChange({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })
  return null
}

// Re-centers the map when `value` changes (e.g. user types lat/lng in the form). Without this
// the map stays at its initial center and the marker can drift out of view.
const FlyTo = ({ target }: { target: Coordinates | null }) => {
  const map = useMap()
  const lat = target?.lat
  const lng = target?.lng
  useEffect(() => {
    if (lat == null || lng == null) return
    map.setView([lat, lng], Math.max(map.getZoom(), POINT_ZOOM))
  }, [lat, lng, map])
  return null
}

export const LocationPicker = ({ value, onChange, sanitaryZoneRadiusMeters, height = 320 }: Props) => {
  const readOnly = !onChange
  const center = value ?? UKRAINE_CENTER
  const initialZoom = value ? POINT_ZOOM : UKRAINE_ZOOM

  return (
    // `isolate` (CSS isolation: isolate) creates a new stacking context so Leaflet's panes
    // (z-index 200–700) cannot punch through modals/popovers above us. Without it the map
    // overlays Radix Dialogs, Tooltips, and Popover content — see shared/ui/dialog.tsx z-50.
    <div className="rounded-md overflow-hidden border isolate relative z-0" style={{ height }}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={initialZoom}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FlyTo target={value} />
        {!readOnly ? <ClickHandler onChange={onChange!} /> : null}
        {value ? <Marker position={[value.lat, value.lng]} /> : null}
        {value && sanitaryZoneRadiusMeters && sanitaryZoneRadiusMeters > 0 ? (
          <Circle
            center={[value.lat, value.lng]}
            radius={sanitaryZoneRadiusMeters}
            pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.1 }}
          />
        ) : null}
      </MapContainer>
    </div>
  )
}
