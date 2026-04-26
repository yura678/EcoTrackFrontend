import type { ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/shared/ui/button'

interface Props {
  readonly title?: string
  readonly description?: string
  readonly icon?: ReactNode
  readonly onRetry?: () => void
}

// Inline failure state for a list/detail region. The global QueryCache already toasts the error;
// this replaces the misleading "No records" empty state (or a stuck skeleton) with an explicit
// failure + retry affordance.
export const ErrorState = ({
  title = 'Something went wrong',
  description = 'The data could not be loaded.',
  icon,
  onRetry,
}: Props) => (
  <div className="flex flex-col items-center justify-center text-center p-12 gap-3 text-muted-foreground">
    {icon ?? <AlertTriangle className="size-12 text-destructive" />}
    <h3 className="text-lg font-semibold text-foreground">{title}</h3>
    <p className="max-w-md">{description}</p>
    {onRetry ? (
      <Button variant="outline" size="sm" className="mt-2" onClick={onRetry}>
        Try again
      </Button>
    ) : null}
  </div>
)
