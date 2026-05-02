import { create } from 'zustand'
import type { Id } from '@domain/shared'
import type { AccessToken, MembershipInfo, MyProfileInfo } from '@domain/auth'
import { matchesPermission } from '@domain/auth'

export type SessionStatus = 'loading' | 'unauthenticated' | 'authenticated'

interface SessionUser {
  readonly id: Id<'User'>
  readonly email: string
  readonly name: string | null
  readonly familyName: string | null
}

interface SessionState {
  status: SessionStatus
  user: SessionUser | null
  activeEnterpriseId: Id<'Enterprise'> | null
  memberships: readonly MembershipInfo[]
  roles: readonly string[]
  permissions: readonly string[]
  isSuperAdmin: boolean
  accessToken: string | null
  accessTokenExpiresAt: Date | null

  // Authoritative hydration — call after login, refresh, switch-enterprise, or whenever a
  // fresh AuthSession is received from the backend. Pure sync setter; no fetch.
  setSession(token: AccessToken, profile: MyProfileInfo): void

  // Token-only update (used by interceptor refresh paths if profile is unchanged — rare).
  // Prefer setSession when a full AuthSession is available.
  setAccessToken(token: string | null, expiresAt: Date | null): void

  // Partial update — refreshes user/memberships/roles/permissions from a profile payload
  // without touching the access token. Used after PATCH /profile/me so Topbar avatar +
  // permission gates react immediately without forcing a full re-hydrate.
  updateProfileFields(profile: MyProfileInfo): void

  setStatus(status: SessionStatus): void

  reset(): void
}

export const useSessionStore = create<SessionState>((set) => ({
  status: 'loading',
  user: null,
  activeEnterpriseId: null,
  memberships: [],
  roles: [],
  permissions: [],
  isSuperAdmin: false,
  accessToken: null,
  accessTokenExpiresAt: null,

  setSession: (token, profile) =>
    set({
      status: 'authenticated',
      user: {
        id: profile.userId,
        email: profile.email,
        name: profile.name,
        familyName: profile.familyName,
      },
      activeEnterpriseId: profile.activeEnterpriseId,
      memberships: profile.memberships,
      roles: profile.roles,
      permissions: profile.permissions,
      isSuperAdmin: profile.isSuperAdmin,
      accessToken: token.token,
      accessTokenExpiresAt: token.expiresAt,
    }),

  setAccessToken: (token, expiresAt) =>
    set({ accessToken: token, accessTokenExpiresAt: expiresAt }),

  updateProfileFields: (profile) =>
    set({
      user: {
        id: profile.userId,
        email: profile.email,
        name: profile.name,
        familyName: profile.familyName,
      },
      activeEnterpriseId: profile.activeEnterpriseId,
      memberships: profile.memberships,
      roles: profile.roles,
      permissions: profile.permissions,
      isSuperAdmin: profile.isSuperAdmin,
    }),

  setStatus: (status) => set({ status }),

  reset: () =>
    set({
      status: 'unauthenticated',
      user: null,
      activeEnterpriseId: null,
      memberships: [],
      roles: [],
      permissions: [],
      isSuperAdmin: false,
      accessToken: null,
      accessTokenExpiresAt: null,
    }),
}))

// Selectors. All "has" hooks return false while status !== 'authenticated' — blocking
// fallback by design: better to flash a hidden control briefly than to leak gated UI
// during the loading window.

export const useAuthStatus = (): SessionStatus => useSessionStore((s) => s.status)

export const useIsAuthenticated = (): boolean =>
  useSessionStore((s) => s.status === 'authenticated')

export const useCurrentUser = (): SessionUser | null => useSessionStore((s) => s.user)

export const useActiveEnterpriseId = (): Id<'Enterprise'> | null =>
  useSessionStore((s) => s.activeEnterpriseId)

export const useMemberships = (): readonly MembershipInfo[] =>
  useSessionStore((s) => s.memberships)

export const useIsSuperAdmin = (): boolean =>
  useSessionStore((s) => s.status === 'authenticated' && s.isSuperAdmin)

// Role checks are literal — they do NOT auto-grant on superAdmin. Use useHasAnyRole(['admin',
// SUPER_ADMIN_ROLE]) when both groups should see the UI. This matches the backend, where
// [Authorize(Roles="admin,superAdmin")] is explicit about which roles unlock an action.
//
// Case-insensitive compare: backend's `roles` payload mixes casings — superAdmin is added as
// lowercase literal, but tenant role names come from Role.Name as stored ("Admin", PascalCase
// from seed). ASP.NET Identity's role-check is itself case-insensitive (NormalizedName), so
// we follow the same contract on the client to avoid silent misses.
const hasRole = (claims: readonly string[], wanted: string): boolean => {
  const w = wanted.toLowerCase()
  return claims.some((c) => c.toLowerCase() === w)
}

export const useHasRole = (role: string): boolean =>
  useSessionStore((s) => s.status === 'authenticated' && hasRole(s.roles, role))

// Permission hooks deliberately do NOT auto-grant SuperAdmin. SuperAdmin lives outside
// any enterprise context, so they have no permission claims for tenant features — they
// are intentionally locked out of permission-gated UI (sites, devices, measurements, …)
// and reach Users / Roles / Enterprises through role gates (useHasAnyRole) instead.
export const useHasPermission = (permission: string): boolean =>
  useSessionStore((s) => {
    if (s.status !== 'authenticated') return false
    return s.permissions.some((claim) => matchesPermission(claim, permission))
  })

export const useHasAnyPermission = (permissions: readonly string[]): boolean =>
  useSessionStore((s) => {
    if (s.status !== 'authenticated') return false
    return permissions.some((p) => s.permissions.some((claim) => matchesPermission(claim, p)))
  })

export const useHasAnyRole = (roles: readonly string[]): boolean =>
  useSessionStore(
    (s) => s.status === 'authenticated' && roles.some((r) => hasRole(s.roles, r)),
  )
