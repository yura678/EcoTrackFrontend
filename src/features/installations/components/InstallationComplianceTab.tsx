import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { ComplianceAggregatePoint } from '@domain/compliance'
import { Label } from '@/shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { severityToColor, severityLabel } from '@/shared/lib/severity-to-color'
import { usePollutantsQuery } from '@features/pollutants/hooks/usePollutantsQuery'

const aggregateColumns: readonly ColumnDef<ComplianceAggregatePoint>[] = [
  { key: 'metric', header: 'Metric', cell: (a) => a.metric, width: '140px' },
  { key: 'limit', header: 'Limit', cell: (a) => `${a.limitValue.toFixed(2)} ${a.limitUnitSymbol}` },
  {
    key: 'actual',
    header: 'Aggregated',
    cell: (a) => (a.aggregatedValue !== null ? a.aggregatedValue.toFixed(2) : '—'),
  },
  {
    key: 'severity',
    header: 'Status',
    cell: (a) => (
      <span style={{ color: severityToColor(a.severity) }} className="font-medium">
        {severityLabel(a.severity)}
      </span>
    ),
    width: '140px',
  },
  { key: 'contributors', header: 'Sources', cell: (a) => a.contributorSourceCount },
  { key: 'events', header: 'Open events', cell: (a) => a.openEventCount },
]

export const InstallationComplianceTab = ({ installationId }: { installationId: Id<'Installation'> }) => {
  const [pollutantId, setPollutantId] = useState<string>('')
  const { data: pollutants = [] } = usePollutantsQuery()
  const fetchAggregates = useUseCase((c) => c.complianceRepository.getInstallationAggregates)

  const aggregates = useQuery({
    queryKey: ['installations', 'aggregates', installationId, pollutantId],
    queryFn: async () =>
      R.getOrThrow(await fetchAggregates(installationId, { pollutantId: Id<'Pollutant'>(pollutantId) })),
    enabled: pollutantId !== '',
  })

  return (
    <div className="space-y-4">
      <div className="space-y-1 max-w-sm">
        <Label>Pollutant</Label>
        <Select value={pollutantId} onValueChange={setPollutantId}>
          <SelectTrigger>
            <SelectValue placeholder="Choose pollutant…" />
          </SelectTrigger>
          <SelectContent>
            {pollutants.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name} ({p.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {pollutantId === '' ? (
        <p className="text-sm text-muted-foreground">Pick a pollutant to view installation-level limit aggregates.</p>
      ) : (
        <DataTable
          columns={aggregateColumns}
          rows={aggregates.data}
          isLoading={aggregates.isLoading}
          rowKey={(a) => `${a.limitId}-${a.metric}`}
        />
      )}
    </div>
  )
}
