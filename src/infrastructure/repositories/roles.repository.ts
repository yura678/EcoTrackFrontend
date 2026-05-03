import type { RolesRepository, RoleSummary } from '@application/roles/ports/RolesRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { AuthorizableRoute } from '@domain/auth'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'

interface RoleDto {
  readonly id: string
  readonly name: string
  readonly enterpriseId: string | null
  readonly enterpriseName: string | null
  readonly isSystem: boolean
}
interface AuthorizableRouteDto {
  readonly routeKey: string
  readonly areaName: string
  readonly controllerName: string
  readonly actionName: string
  readonly controllerDescription?: string
}

const toRole = (dto: RoleDto): RoleSummary => ({
  id: Id<'Role'>(dto.id),
  name: dto.name,
  enterpriseId: dto.enterpriseId ? Id<'Enterprise'>(dto.enterpriseId) : null,
  enterpriseName: dto.enterpriseName,
  isSystem: dto.isSystem,
})

const toRoute = (dto: AuthorizableRouteDto): AuthorizableRoute => ({
  routeKey: dto.routeKey,
  areaName: dto.areaName,
  controllerName: dto.controllerName,
  actionName: dto.actionName,
  controllerDescription: dto.controllerDescription,
})

export const rolesRepository: RolesRepository = {
  async listAll() {
    const res = await http.get<readonly RoleDto[]>('/roles/all')
    const r = unwrap<readonly RoleDto[]>(res)
    return r.ok ? Ok(r.value.map(toRole)) : r
  },
  async listEnterprise() {
    const res = await http.get<readonly RoleDto[]>('/roles')
    const r = unwrap<readonly RoleDto[]>(res)
    return r.ok ? Ok(r.value.map(toRole)) : r
  },
  async getAuthorizableRoutes() {
    const res = await http.get<readonly AuthorizableRouteDto[]>('/roles/authorizable-routes')
    const r = unwrap<readonly AuthorizableRouteDto[]>(res)
    return r.ok ? Ok(r.value.map(toRoute)) : r
  },
  async getPermissions(roleId) {
    const res = await http.get<readonly string[]>(`/roles/${roleId}/permissions`)
    return unwrap<readonly string[]>(res)
  },
  async create(input) {
    const res = await http.post('/roles', input)
    return unwrap<void>(res)
  },
  async updatePermissions(input) {
    // Backend `UpdatePermissions(Guid roleId, [FromBody] List<string> permissions)` expects
    // a raw JSON array, not a wrapping object — send permissions directly.
    const res = await http.put(`/roles/${input.roleId}/permissions`, input.permissions)
    return unwrap<void>(res)
  },
  async delete(roleId) {
    const res = await http.delete(`/roles/${roleId}`)
    return unwrap<void>(res)
  },
}
