import type { Id } from '@domain/shared'
import type { AuditAction, AuditTargetType } from './audit-log-meta'

export interface AdminAuditLog {
  readonly id: Id<'AdminAuditLog'>
  readonly occurredAt: Date
  readonly actorUserId: Id<'User'>
  readonly actorEmail: string
  readonly actorRole: string | null
  readonly action: AuditAction
  readonly targetType: AuditTargetType
  readonly targetId: string | null
  readonly targetLabel: string | null
  readonly enterpriseId: Id<'Enterprise'> | null
  readonly details: unknown
  readonly ipAddress: string | null
  readonly userAgent: string | null
}
