import type { Id, Result } from '@domain/shared'
import type { AuthorizableRoute } from '@domain/auth'

export interface RoleSummary {
  readonly id: Id<'Role'>
  readonly name: string
  readonly enterpriseId: Id<'Enterprise'> | null
  readonly enterpriseName: string | null
  readonly isSystem: boolean
}

export interface CreateRoleInput {
  readonly name: string
  readonly enterpriseId?: Id<'Enterprise'>
}

export interface UpdateRolePermissionsInput {
  readonly roleId: Id<'Role'>
  readonly permissions: readonly string[]
}

export interface RolesRepository {
  listAll(): Promise<Result<readonly RoleSummary[]>>
  listEnterprise(): Promise<Result<readonly RoleSummary[]>>
  getAuthorizableRoutes(): Promise<Result<readonly AuthorizableRoute[]>>
  getPermissions(roleId: Id<'Role'>): Promise<Result<readonly string[]>>
  create(input: CreateRoleInput): Promise<Result<void>>
  updatePermissions(input: UpdateRolePermissionsInput): Promise<Result<void>>
  delete(roleId: Id<'Role'>): Promise<Result<void>>
}
