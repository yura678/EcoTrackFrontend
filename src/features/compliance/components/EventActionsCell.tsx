import { RotateCcw, Search, XCircle } from 'lucide-react'
import type { ComplianceEvent } from '@domain/compliance'
import { Button } from '@/shared/ui/button'
import { useInvestigateComplianceEvent } from '../hooks/useInvestigateComplianceEvent'
import { useReopenComplianceEvent } from '../hooks/useReopenComplianceEvent'

interface Props {
  readonly event: ComplianceEvent
  // Parent owns the dialog state (one CloseEventDialog per page, not per row).
  readonly onRequestClose: (event: ComplianceEvent) => void
}

export const EventActionsCell = ({ event, onRequestClose }: Props) => {
  const investigate = useInvestigateComplianceEvent()
  const reopen = useReopenComplianceEvent()

  if (event.status === 'Closed') {
    return (
      <div className="flex gap-1 justify-end">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => reopen.mutate(event.id)}
          disabled={reopen.isPending}
          aria-label="Reopen event"
          title="Reopen event"
        >
          <RotateCcw className="size-4 text-emerald-600" />
        </Button>
      </div>
    )
  }

  return (
    <div className="flex gap-1 justify-end">
      {event.status === 'Open' ? (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => investigate.mutate(event.id)}
          disabled={investigate.isPending}
          aria-label="Start investigating"
          title="Start investigating"
        >
          <Search className="size-4" />
        </Button>
      ) : null}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => onRequestClose(event)}
        aria-label="Close event"
        title="Close event"
      >
        <XCircle className="size-4 text-destructive" />
      </Button>
    </div>
  )
}
