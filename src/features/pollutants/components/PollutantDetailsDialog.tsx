import type { ReactNode } from 'react'
import type { Pollutant } from '@domain/emission-source'
import {
  MEASURE_UNIT_DIMENSION_LABELS,
  POLLUTANT_CATEGORY_LABELS,
  POLLUTANT_MEDIA_LABELS,
} from '@domain/emission-source'
import { Badge } from '@/shared/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'

interface Props {
  readonly pollutant: Pollutant | null
  readonly canonicalUnitSymbol?: string
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

const Row = ({ label, value }: { readonly label: string; readonly value: ReactNode }) => (
  <div className="flex items-center justify-between gap-4 border-b py-2 last:border-b-0">
    <span className="text-sm text-muted-foreground">{label}</span>
    <span className="text-right text-sm font-medium">{value}</span>
  </div>
)

const num = (v: number | null, suffix = ''): string => (v === null ? '—' : `${v}${suffix}`)
const date = (d: Date | null): string => (d ? d.toISOString().slice(0, 10) : '—')

export const PollutantDetailsDialog = ({
  pollutant,
  canonicalUnitSymbol,
  open,
  onOpenChange,
}: Props) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{pollutant ? `${pollutant.code} — ${pollutant.name}` : 'Pollutant'}</DialogTitle>
        <DialogDescription>Reference data from the pollutant catalog.</DialogDescription>
      </DialogHeader>
      {pollutant ? (
        <div>
          <Row label="Code" value={<span className="font-mono">{pollutant.code}</span>} />
          <Row label="CAS number" value={pollutant.casNumber ?? '—'} />
          <Row
            label="Category"
            value={<Badge variant="secondary">{POLLUTANT_CATEGORY_LABELS[pollutant.category]}</Badge>}
          />
          <Row label="Media" value={<Badge variant="outline">{POLLUTANT_MEDIA_LABELS[pollutant.media]}</Badge>} />
          <Row label="Default dimension" value={MEASURE_UNIT_DIMENSION_LABELS[pollutant.defaultDimension]} />
          <Row label="Canonical unit" value={canonicalUnitSymbol ?? '—'} />
          <Row label="Molar mass" value={num(pollutant.molarMass, ' g/mol')} />
          <Row label="O₂ reference" value={num(pollutant.defaultO2Reference, ' %')} />
          <Row label="E-PRTR threshold" value={num(pollutant.eprtrThresholdKgYear, ' kg/yr')} />
          <Row label="Created" value={date(pollutant.createdAt)} />
          <Row label="Updated" value={date(pollutant.updatedAt)} />
        </div>
      ) : null}
    </DialogContent>
  </Dialog>
)
