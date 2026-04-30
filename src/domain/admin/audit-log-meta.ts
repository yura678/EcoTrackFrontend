import type { LucideIcon } from 'lucide-react'
import {
  Building2,
  IdCard,
  KeyRound,
  MailPlus,
  UsersRound,
} from 'lucide-react'

type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline'

// Mirrors src/Domain/Entities/Auditing/AuditAction.cs. Keep names identical to the
// backend enum so the API filter (?action=...) accepts them as-is.
export const AUDIT_ACTIONS = [
  'UserInvited',
  'UserCreated',
  'UserRoleChanged',
  'UserMembershipRevoked',
  'UserPasswordResetCompleted',
  'UserAccountUnlocked',
  'RoleCreated',
  'RoleDeleted',
  'RolePermissionsChanged',
  'UserPasswordResetRequested',
  'UserSessionsRevoked',
  'UserEmailChanged',
  'EnterpriseApproved',
  'EnterpriseRejected',
  'UserMembershipRestored',
] as const
export type AuditAction = (typeof AUDIT_ACTIONS)[number]

// Mirrors src/Domain/Entities/Auditing/AuditTargetType.cs.
export const AUDIT_TARGET_TYPES = [
  'User',
  'Role',
  'Membership',
  'Invitation',
  'Enterprise',
] as const
export type AuditTargetType = (typeof AUDIT_TARGET_TYPES)[number]

export interface AuditActionMeta {
  readonly label: string
  readonly variant: BadgeVariant
}

export const AUDIT_ACTION_META: Record<AuditAction, AuditActionMeta> = {
  UserInvited: { label: 'User invited', variant: 'default' },
  UserCreated: { label: 'User created', variant: 'default' },
  UserRoleChanged: { label: 'Role changed', variant: 'default' },
  UserMembershipRevoked: { label: 'Membership revoked', variant: 'destructive' },
  UserPasswordResetCompleted: { label: 'Password reset completed', variant: 'destructive' },
  UserAccountUnlocked: { label: 'Account unlocked', variant: 'default' },
  RoleCreated: { label: 'Role created', variant: 'default' },
  RoleDeleted: { label: 'Role deleted', variant: 'destructive' },
  RolePermissionsChanged: { label: 'Role permissions changed', variant: 'default' },
  UserPasswordResetRequested: { label: 'Password reset requested', variant: 'destructive' },
  UserSessionsRevoked: { label: 'Sessions revoked', variant: 'destructive' },
  UserEmailChanged: { label: 'Email changed', variant: 'default' },
  EnterpriseApproved: { label: 'Enterprise approved', variant: 'default' },
  EnterpriseRejected: { label: 'Enterprise rejected', variant: 'destructive' },
  UserMembershipRestored: { label: 'Membership restored', variant: 'default' },
}

export interface AuditTargetTypeMeta {
  readonly label: string
  readonly Icon: LucideIcon
}

export const AUDIT_TARGET_TYPE_META: Record<AuditTargetType, AuditTargetTypeMeta> = {
  User: { label: 'User', Icon: UsersRound },
  Role: { label: 'Role', Icon: KeyRound },
  Membership: { label: 'Membership', Icon: IdCard },
  Invitation: { label: 'Invitation', Icon: MailPlus },
  Enterprise: { label: 'Enterprise', Icon: Building2 },
}

export const isKnownAuditAction = (s: string): s is AuditAction =>
  (AUDIT_ACTIONS as readonly string[]).includes(s)

export const isKnownAuditTargetType = (s: string): s is AuditTargetType =>
  (AUDIT_TARGET_TYPES as readonly string[]).includes(s)
