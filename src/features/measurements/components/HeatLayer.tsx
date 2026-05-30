import { useEffect, useState } from 'react'
import L from 'leaflet'
import 'leaflet.heat'
import { useMap, useMapEvents } from 'react-leaflet'
import type { HeatmapPoint } from '@domain/measurement'
import { VIRIDIS_STOPS, percentile } from '@/shared/lib/heatmap-gradient'

// leaflet.heat schedules its first redraw via requestAnimationFrame inside addTo and
// does not cancel that frame in onRemove. In React 19 StrictMode (double mount/unmount)
// the rAF callback fires after the layer was detached and crashes inside getSize because
// `this._map` is null. Guard the prototype once at module load so every instance is safe.
type HeatLayerProto = { _redraw: (this: { _map: unknown }) => void; __ecotrackSafe?: boolean }
const proto = (L as unknown as { HeatLayer?: { prototype: HeatLayerProto } }).HeatLayer?.prototype
if (proto && !proto.__ecotrackSafe) {
  const original = proto._redraw
  proto._redraw = function () {
    if (!this._map) return
    return original.call(this)
  }
  proto.__ecotrackSafe = true
}

interface Props {
  readonly points: readonly HeatmapPoint[]
  // Stable normalization denominator (global p98 across the whole tenant, ignoring the
  // viewport). When provided, point colour is value/scaleMax and does NOT shift as the
  // user pans/zooms. Falls back to per-viewport p98 while the scale is still loading.
  readonly scaleMax?: number
}

// Fixed pixel radius — NOT geographic. This is the natural behaviour for a density heatmap:
// zoom in → sources spread apart in pixels → distinct blobs you can read individually; zoom
// out → they converge into an aggregate cloud. A geographic (metres-anchored) radius did the
// opposite — it grew the blob with zoom so nearby sources merged into one giant smear when you
// zoomed in. Colour stability across zoom is handled separately by the stable scaleMax and by
// pinning maxZoom to the current zoom (see below), so the radius no longer needs to be
// geographic to keep brightness consistent.
const HEAT_RADIUS = 28

// Clip at scaleMax (global p98) so a single outlier does not flatten the rest of the
// heatmap into invisibility, and the colour of a given source stays constant regardless of
// what else is in view. Anything above the ceiling saturates at 1.0.
const buildHeatPoints = (
  points: readonly HeatmapPoint[],
  scaleMax?: number,
): [number, number, number][] => {
  if (points.length === 0) return []
  const ceiling =
    scaleMax && scaleMax > 0 ? scaleMax : percentile(points.map((p) => p.value), 0.98)
  const denom = ceiling > 0 ? ceiling : 1
  return points.map((p) => [p.coords.lat, p.coords.lng, Math.min(1, p.value / denom)])
}

export const HeatLayer = ({ points, scaleMax }: Props) => {
  const map = useMap()
  const [zoom, setZoom] = useState(() => map.getZoom())

  useMapEvents({
    zoomend: () => setZoom(map.getZoom()),
  })

  useEffect(() => {
    // zoom (state, updated on zoomend) re-runs this only to refresh maxZoom below; the
    // radius itself is fixed in pixels.
    const currentZoom = map.getZoom()
    const layer = (
      L as unknown as { heatLayer: (d: [number, number, number][], o: object) => L.Layer }
    )
      .heatLayer(buildHeatPoints(points, scaleMax), {
        radius: HEAT_RADIUS,
        blur: HEAT_RADIUS * 0.6,
        // CRITICAL: leaflet.heat decays every point's intensity by 1/2^(maxZoom - zoom)
        // (HeatLayer.js line 134). A fixed maxZoom therefore makes the SAME source fade to
        // teal when zoomed out and glow yellow when zoomed in. Pinning maxZoom to the
        // current zoom forces that factor to 1, so colour reflects value/scaleMax at every
        // scale. The layer is rebuilt on each zoomend, so this stays current.
        maxZoom: currentZoom,
        gradient: VIRIDIS_STOPS,
      })
      .addTo(map)
    return () => {
      map.removeLayer(layer)
    }
  }, [map, points, scaleMax, zoom])

  return null
}
