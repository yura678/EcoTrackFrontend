import type { AuditTargetType } from '@domain/admin'
import { AUDIT_TARGET_TYPE_META } from '@domain/admin'

interface Props {
  readonly targetType: AuditTargetType
  readonly targetLabel: string | null
  readonly targetId: string | null
}

export const AuditTargetCell = ({ targetType, targetLabel, targetId }: Props) => {
  const meta = AUDIT_TARGET_TYPE_META[targetType]
  // Defensive: a server-side enum value we don't know yet would land here as `undefined`
  // because the cast in the repository is unchecked. Fall back to a bare label.
  if (!meta) {
    return (
      <span className="text-muted-foreground">
        {targetLabel ?? targetType ?? '—'}
      </span>
    )
  }
  const { Icon, label } = meta

  return (
    <div className="flex items-center gap-2 min-w-0">
      <Icon className="size-3.5 text-muted-foreground shrink-0" aria-hidden />
      {targetLabel ? (
        <span className="truncate" title={targetLabel}>
          {targetLabel}
        </span>
      ) : (
        <span className="flex items-baseline gap-1.5">
          <span>{label}</span>
          {targetId ? (
            <span className="text-muted-foreground text-xs">
              #{targetId.slice(0, 8)}
            </span>
          ) : null}
        </span>
      )}
    </div>
  )
}
