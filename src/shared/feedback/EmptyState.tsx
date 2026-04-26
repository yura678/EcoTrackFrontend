import type { ReactNode } from 'react'
import { Inbox } from 'lucide-react'

interface Props {
  readonly title?: string
  readonly description?: string
  readonly icon?: ReactNode
  readonly action?: ReactNode
}

export const EmptyState = ({
  title = 'Nothing here yet',
  description = 'No data available.',
  icon,
  action,
}: Props) => (
  <div className="flex flex-col items-center justify-center text-center p-12 gap-3 text-muted-foreground">
    {icon ?? <Inbox className="size-12" />}
    <h3 className="text-lg font-semibold text-foreground">{title}</h3>
    <p className="max-w-md">{description}</p>
    {action ? <div className="mt-2">{action}</div> : null}
  </div>
)
