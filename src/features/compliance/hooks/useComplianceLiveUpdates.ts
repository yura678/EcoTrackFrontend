import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  COMPLIANCE_EVENT_TYPE_LABELS,
  type ComplianceEventType,
} from '@domain/compliance'
// TODO: wire complianceHub through the DI container so features/ depends on an application
// port instead of importing the infrastructure adapter directly. Until then, suppress the
// architectural lint rule for this one live-updates hook.
// eslint-disable-next-line no-restricted-imports
import { complianceHub } from '@infrastructure/signalr/compliance-hub.client'
import { useSessionStore } from '@stores/session.store'
import { complianceKeys } from '@features/measurements/keys'

// Subset of ComplianceEventDto the hub pushes — only the fields we read here. We don't
// bind the full type because the hub payload is raw JSON (camelCase from System.Text.Json),
// not the parsed domain model.
interface ComplianceEventHubPayload {
  readonly id?: string
  readonly eventType?: ComplianceEventType
  readonly emissionSourceCode?: string | null
  readonly resolvedByUserId?: string | null
}

const summary = (payload: unknown): ComplianceEventHubPayload => {
  if (payload === null || typeof payload !== 'object') return {}
  return payload as ComplianceEventHubPayload
}

const labelFor = (eventType: ComplianceEventType | undefined) =>
  eventType ? COMPLIANCE_EVENT_TYPE_LABELS[eventType] ?? eventType : 'compliance event'

export const useComplianceLiveUpdates = () => {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const accessToken = useSessionStore((s) => s.accessToken)
  const userId = useSessionStore((s) => s.user?.id ?? null)

  useEffect(() => {
    if (!userId || !accessToken) {
      void complianceHub.stop()
      return
    }
    void complianceHub.start({
      // Non-reactive getter — SignalR needs to pull the latest token on reconnect, so we
      // read straight from the store (snapshot) rather than capturing the value above.
      getToken: () => useSessionStore.getState().accessToken,
      onEvent: (event, payload) => {
        const dto = summary(payload)

        void qc.invalidateQueries({ queryKey: complianceKeys.heatmapAll })
        void qc.invalidateQueries({ queryKey: complianceKeys.eventsList })
        // Refresh the detail query so a Sheet that another tab/user has open for THIS
        // event re-fetches and reflects the new status. ComplianceEventDetailsSheet keys
        // on ['compliance', 'event', eventId]; the list invalidate above doesn't cover
        // that branch because TanStack matches by key prefix.
        if (dto.id) {
          void qc.invalidateQueries({ queryKey: ['compliance', 'event', dto.id] })
        }

        // Surface as a toast so users notice transitions anywhere in the app, not only
        // when they happen to be on /notifications. The hub only
        // pushes events for the current enterprise group, so no cross-tenant leakage.
        const title = labelFor(dto.eventType)
        const code = dto.emissionSourceCode
        const description = code ? `Source ${code}` : undefined

        // Suppress the broadcast echo when the actor is the current user — their own
        // mutation already showed an immediate optimistic toast. resolvedByUserId is set
        // for Closed events; Investigating / Reopened transitions carry it too via the
        // resolution-author bridge on the DTO.
        const isSelfActor = dto.resolvedByUserId !== undefined
          && dto.resolvedByUserId !== null
          && dto.resolvedByUserId === userId

        if (event === 'ComplianceEventOpened') {
          // Opened events are detector-emitted, no user actor — always show.
          toast.warning(`New event: ${title}`, {
            description,
            action: { label: 'View', onClick: () => navigate('/notifications') },
          })
        } else if (event === 'ComplianceEventClosed') {
          if (isSelfActor) return
          toast.success(`Event closed: ${title}`, { description })
        } else if (event === 'ComplianceEventInvestigating') {
          if (isSelfActor) return
          toast.info(`Event under investigation: ${title}`, { description })
        } else if (event === 'ComplianceEventReopened') {
          if (isSelfActor) return
          toast.warning(`Event reopened: ${title}`, { description })
        }
      },
    })
    return () => {
      void complianceHub.stop()
    }
  }, [userId, accessToken, qc, navigate])
}
