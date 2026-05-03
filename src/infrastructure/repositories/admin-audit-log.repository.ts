import type { AdminAuditLogRepository } from '@application/admin-audit-log/ports/AdminAuditLogRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { AdminAuditLog, AuditAction, AuditTargetType } from '@domain/admin'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'
import { toPageResult } from '@infrastructure/mappers/page-result.mapper'
import type { PageResultDto } from '@infrastructure/dtos/common.dto'

interface AdminAuditLogDto {
  readonly id: string
  readonly occurredAt: string
  readonly actorUserId: string
  readonly actorEmail: string
  readonly actorRole: string | null
  readonly action: string
  readonly targetType: string
  readonly targetId: string | null
  readonly targetLabel: string | null
  readonly enterpriseId: string | null
  readonly details: unknown
  readonly ipAddress: string | null
  readonly userAgent: string | null
}

const toLog = (dto: AdminAuditLogDto): AdminAuditLog => ({
  id: Id<'AdminAuditLog'>(dto.id),
  occurredAt: new Date(dto.occurredAt),
  actorUserId: Id<'User'>(dto.actorUserId),
  actorEmail: dto.actorEmail,
  actorRole: dto.actorRole,
  // Backend guarantees these are valid enum strings; cast keeps the consumer typed without a
  // runtime check on every row. If a new server-side action appears, the page falls back to
  // a neutral Badge instead of crashing.
  action: dto.action as AuditAction,
  targetType: dto.targetType as AuditTargetType,
  targetId: dto.targetId,
  targetLabel: dto.targetLabel,
  enterpriseId: dto.enterpriseId ? Id<'Enterprise'>(dto.enterpriseId) : null,
  details: dto.details ?? null,
  ipAddress: dto.ipAddress,
  userAgent: dto.userAgent,
})

export const adminAuditLogRepository: AdminAuditLogRepository = {
  async getPage(filters) {
    const res = await http.get<PageResultDto<AdminAuditLogDto>>('/admin/audit-log', {
      params: {
        action: filters.action,
        targetType: filters.targetType,
        targetId: filters.targetId,
        actorUserId: filters.actorUserId,
        from: filters.from?.toISOString(),
        to: filters.to?.toISOString(),
        page: filters.page,
        pageSize: filters.pageSize,
      },
    })
    const r = unwrap<PageResultDto<AdminAuditLogDto>>(res)
    return r.ok ? Ok(toPageResult(r.value, toLog)) : r
  },
  async getForUser(userId, page, pageSize) {
    const res = await http.get<PageResultDto<AdminAuditLogDto>>(`/users/${userId}/audit`, {
      params: { page, pageSize },
    })
    const r = unwrap<PageResultDto<AdminAuditLogDto>>(res)
    return r.ok ? Ok(toPageResult(r.value, toLog)) : r
  },
}
