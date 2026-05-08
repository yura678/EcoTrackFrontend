import { format } from 'date-fns'
import {
  INSTALLATION_STATUS_LABELS,
  type Installation,
  type InstallationStatus,
} from '@domain/enterprise'
import { Badge } from '@/shared/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'

const statusVariant = (s: InstallationStatus): 'default' | 'secondary' | 'destructive' | 'outline' => {
  if (s === 'Operating') return 'default'
  if (s === 'TemporarilyShutDown') return 'secondary'
  if (s === 'Decommissioned') return 'destructive'
  return 'outline'
}

export const InstallationOverviewTab = ({ installation }: { installation: Installation }) => (
  <Card>
    <CardHeader>
      <CardTitle>Installation</CardTitle>
      <CardDescription>Core attributes of this installation.</CardDescription>
    </CardHeader>
    <CardContent className="space-y-2 text-sm">
      <div className="flex justify-between"><span className="text-muted-foreground">Name</span><span>{installation.name}</span></div>
      <div className="flex justify-between"><span className="text-muted-foreground">IED category</span><span>{installation.iedCategory?.code ?? '—'}</span></div>
      {installation.iedCategory?.description ? (
        <div className="text-xs text-muted-foreground italic">{installation.iedCategory.description}</div>
      ) : null}
      <div className="flex justify-between items-center">
        <span className="text-muted-foreground">Status</span>
        <Badge variant={statusVariant(installation.status)}>{INSTALLATION_STATUS_LABELS[installation.status]}</Badge>
      </div>
      <div className="flex justify-between"><span className="text-muted-foreground">Created</span><span>{format(installation.createdAt, 'yyyy-MM-dd HH:mm')}</span></div>
      <div className="flex justify-between"><span className="text-muted-foreground">Updated</span><span>{installation.updatedAt ? format(installation.updatedAt, 'yyyy-MM-dd HH:mm') : '—'}</span></div>
    </CardContent>
  </Card>
)
