import { useMemo } from 'react'
import { CircleMarker, Popup } from 'react-leaflet'
import type { ComplianceAggregatePoint } from '@domain/compliance'
import { severityToColor } from '@/shared/lib/severity-to-color'

interface Props {
  readonly points: readonly ComplianceAggregatePoint[]
}

interface InstallationGroup {
  readonly installationId: string
  readonly installationName: string
  readonly latitude: number
  readonly longitude: number
  readonly rows: readonly ComplianceAggregatePoint[]
}

const worstSeverity = (
  items: readonly ComplianceAggregatePoint[],
): ComplianceAggregatePoint['severity'] => {
  if (items.some((i) => i.severity === 'exceedance')) return 'exceedance'
  if (items.some((i) => i.severity === 'warning')) return 'warning'
  if (items.some((i) => i.severity === 'green')) return 'green'
  return 'unknown'
}

// One CircleMarker per installation, placed at the centroid of its geolocated sources (carried
// on each aggregate row). The popup lists that installation's MassFlow / AnnualLoad rows.
// Installations whose rows carry no coordinate are silently skipped.
export const MassFlowMarkerLayer = ({ points }: Props) => {
  const groups = useMemo<readonly InstallationGroup[]>(() => {
    const byInstallation = new Map<string, ComplianceAggregatePoint[]>()
    for (const p of points) {
      const list = byInstallation.get(p.installationId)
      if (list) list.push(p)
      else byInstallation.set(p.installationId, [p])
    }

    const result: InstallationGroup[] = []
    for (const [installationId, rows] of byInstallation) {
      const geo = rows.find((r) => r.latitude !== null && r.longitude !== null)
      if (!geo) continue
      result.push({
        installationId,
        installationName: rows[0].installationName,
        latitude: geo.latitude!,
        longitude: geo.longitude!,
        rows,
      })
    }
    return result
  }, [points])

  if (groups.length === 0) return null

  return (
    <>
      {groups.map((g) => {
        const color = severityToColor(worstSeverity(g.rows))
        return (
          <CircleMarker
            key={g.installationId}
            center={[g.latitude, g.longitude]}
            radius={14}
            pathOptions={{
              color,
              fillColor: color,
              fillOpacity: 0.35,
              weight: 3,
              dashArray: '4 4',
            }}
          >
            <Popup>
              <div className="space-y-2 text-sm min-w-[260px]">
                <div className="font-semibold">{g.installationName}</div>
                <table className="w-full text-xs">
                  <thead className="text-muted-foreground">
                    <tr>
                      <th className="text-left font-normal">Metric</th>
                      <th className="text-right font-normal">Actual</th>
                      <th className="text-right font-normal">Limit</th>
                      <th className="text-right font-normal">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.rows.map((row) => (
                      <tr key={`${row.limitId}-${row.metric}`}>
                        <td>{row.metric}</td>
                        <td className="text-right tabular-nums">
                          {row.aggregatedValue !== null ? row.aggregatedValue.toFixed(2) : '—'}
                        </td>
                        <td className="text-right tabular-nums">
                          {row.limitValue.toFixed(2)} {row.limitUnitSymbol}
                        </td>
                        <td
                          className="text-right font-medium"
                          style={{ color: severityToColor(row.severity) }}
                        >
                          {row.severity}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Popup>
          </CircleMarker>
        )
      })}
    </>
  )
}
