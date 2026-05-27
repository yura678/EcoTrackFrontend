import { ArrowRight } from 'lucide-react'
import type { AuditAction } from '@domain/admin'

interface Props {
  readonly action: AuditAction
  readonly details: unknown
}

const pickString = (obj: unknown, key: string): string | null => {
  if (obj === null || typeof obj !== 'object') return null
  const value = (obj as Record<string, unknown>)[key]
  return typeof value === 'string' && value.length > 0 ? value : null
}

const pickBool = (obj: unknown, key: string): boolean | null => {
  if (obj === null || typeof obj !== 'object') return null
  const value = (obj as Record<string, unknown>)[key]
  return typeof value === 'boolean' ? value : null
}

const Muted = ({ children }: { children: React.ReactNode }) => (
  <span className="text-muted-foreground">{children}</span>
)

const Label = ({ children }: { children: React.ReactNode }) => (
  <span className="text-muted-foreground">{children}</span>
)

const Field = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <span className="inline-flex items-baseline gap-1">
    <Label>{label}:</Label>
    <span className="font-medium">{value}</span>
  </span>
)

const Sep = () => <span className="text-muted-foreground/60 mx-1">·</span>

const JsonFallback = ({ details }: { details: unknown }) => (
  <pre className="whitespace-pre-wrap break-all text-xs text-muted-foreground max-h-24 overflow-auto rounded bg-muted/40 p-1.5">
    {JSON.stringify(details, null, 2)}
  </pre>
)

export const AuditDetailsCell = ({ action, details }: Props) => {
  if (details == null) {
    // Actions that intentionally log no payload (UserSessionsRevoked, EnterpriseApproved, …).
    return <Muted>—</Muted>
  }

  switch (action) {
    case 'UserInvited': {
      const email = pickString(details, 'email')
      const roleId = pickString(details, 'roleId')
      return (
        <div className="flex flex-wrap items-baseline">
          {email ? <Field label="Email" value={email} /> : null}
          {email && roleId ? <Sep /> : null}
          {roleId ? <Field label="Role" value={<code>{roleId.slice(0, 8)}</code>} /> : null}
        </div>
      )
    }
    case 'UserPasswordResetCompleted': {
      const completedBy = pickString(details, 'completedBy') ?? 'self-service'
      const invalidated = pickBool(details, 'sessionsInvalidated')
      return (
        <div className="flex flex-wrap items-baseline">
          <Field label="By" value={completedBy} />
          {invalidated !== null ? (
            <>
              <Sep />
              <Field label="Sessions invalidated" value={invalidated ? 'yes' : 'no'} />
            </>
          ) : null}
        </div>
      )
    }
    case 'UserPasswordResetRequested': {
      const initiatedBy = pickString(details, 'initiatedBy')
      return initiatedBy ? (
        <Field label="Initiated by" value={initiatedBy} />
      ) : (
        <Muted>—</Muted>
      )
    }
    case 'UserAccountUnlocked': {
      const wasLocked = pickBool(details, 'wasLocked')
      return wasLocked === null ? (
        <Muted>—</Muted>
      ) : (
        <Field label="Was locked" value={wasLocked ? 'yes' : 'no'} />
      )
    }
    case 'UserEmailChanged': {
      const oldEmail = pickString(details, 'oldEmail')
      const newEmail = pickString(details, 'newEmail')
      if (!oldEmail && !newEmail) return <JsonFallback details={details} />
      return (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-medium">{oldEmail ?? <Muted>—</Muted>}</span>
          <ArrowRight className="size-3.5 text-muted-foreground" />
          <span className="font-medium">{newEmail ?? <Muted>—</Muted>}</span>
        </div>
      )
    }
    case 'EnterpriseRejected': {
      const reason = pickString(details, 'reason')
      return reason ? (
        <span className="line-clamp-2" title={reason}>
          <Label>Reason:</Label> <span className="font-medium">{reason}</span>
        </span>
      ) : (
        <Muted>—</Muted>
      )
    }
    case 'UserSessionsRevoked':
    case 'EnterpriseApproved':
    case 'UserCreated':
    case 'RoleCreated':
    case 'RoleDeleted':
    case 'RolePermissionsChanged':
    case 'UserRoleChanged':
    case 'UserMembershipRevoked':
      // No structured payload defined for these yet — render whatever the server sent so
      // future additions surface without code changes here.
      return <JsonFallback details={details} />
    default:
      return <JsonFallback details={details} />
  }
}
