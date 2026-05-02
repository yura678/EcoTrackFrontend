import type { Id, PageResult, Result } from '@domain/shared'
import type { AdminAuditLog } from '@domain/admin'

export interface AdminAuditLogFilters {
  readonly action?: string
  readonly targetType?: string
  readonly targetId?: string
  readonly actorUserId?: Id<'User'>
  readonly from?: Date
  readonly to?: Date
  readonly page: number
  readonly pageSize: number
}

export interface AdminAuditLogRepository {
  getPage(filters: AdminAuditLogFilters): Promise<Result<PageResult<AdminAuditLog>>>
  getForUser(userId: Id<'User'>, page: number, pageSize: number): Promise<Result<PageResult<AdminAuditLog>>>
}
