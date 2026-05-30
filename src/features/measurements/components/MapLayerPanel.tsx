import type { ReactNode } from 'react'
import { Activity, Map as MapIcon, ShieldAlert } from 'lucide-react'
import { Card, CardContent } from '@/shared/ui/card'
import { Checkbox } from '@/shared/ui/checkbox'
import { Label } from '@/shared/ui/label'

export type LayerId = 'intensity' | 'compliance' | 'sanitaryZones' | 'massFlow'

interface LayerOption {
  readonly id: LayerId
  readonly label: string
  readonly icon: ReactNode
  readonly hint?: string
}

const LAYERS: readonly LayerOption[] = [
  { id: 'intensity', label: 'Intensity', icon: <MapIcon className="size-4" /> },
  {
    id: 'compliance',
    label: 'Compliance markers',
    icon: <ShieldAlert className="size-4" />,
    hint: 'Pick a scope',
  },
  { id: 'sanitaryZones', label: 'Sanitary zones', icon: <Activity className="size-4" /> },
  { id: 'massFlow', label: 'Mass-flow heat', icon: <Activity className="size-4" />, hint: 'Per-installation' },
]

interface Props {
  readonly enabled: readonly LayerId[]
  readonly onToggle: (id: LayerId, next: boolean) => void
  readonly disabled?: Partial<Record<LayerId, string>>
}

export const MapLayerPanel = ({ enabled, onToggle, disabled }: Props) => (
  <Card>
    <CardContent className="p-3 space-y-3 text-sm">
      <div className="font-medium">Layers</div>
      {LAYERS.map((l) => {
        const isOn = enabled.includes(l.id)
        const disabledReason = disabled?.[l.id]
        return (
          <div key={l.id} className="flex items-start gap-2">
            <Checkbox
              id={`layer-${l.id}`}
              checked={isOn}
              disabled={Boolean(disabledReason)}
              onCheckedChange={(v) => onToggle(l.id, v === true)}
              className="mt-0.5"
            />
            <Label
              htmlFor={`layer-${l.id}`}
              className="flex flex-col cursor-pointer font-normal leading-tight gap-0.5"
            >
              <span className="flex items-center gap-2">
                {l.icon}
                {l.label}
              </span>
              {(disabledReason ?? l.hint) ? (
                <span className="text-xs text-muted-foreground pl-6">
                  {disabledReason ?? l.hint}
                </span>
              ) : null}
            </Label>
          </div>
        )
      })}
    </CardContent>
  </Card>
)
