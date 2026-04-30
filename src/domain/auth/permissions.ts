// Single source of truth for permission keys mirrored from the backend's DynamicPermission
// claim format. Backend's DynamicPermissionService builds the key at runtime as
// `${area}:${controller}:` from MVC route values; no controllers in EcoTrack/src/Api carry
// an [Area] attribute, and ASP.NET strips the "Controller" suffix from descriptor.ControllerName.
// So the live shape is `:{ControllerShortName}:` — that's what RoleClaim rows store and that's
// what we must match against.
//
// Reference catalogs gated only by [Authorize] (Sector, IedCategory, Pollutant, MeasureUnit)
// are intentionally absent — they're available to any authenticated user and must NOT be
// wrapped with <RequirePermission>.

export const PERM = {
  MEASUREMENT: ':Measurement:',
  COMPLIANCE_EVENT: ':ComplianceEvent:',
  COMPLIANCE_AUDIT: ':ComplianceAudit:',
  // Backend controller class is `MonitoringDevicesController` (plural), so the dynamic
  // permission key ASP.NET emits is `:MonitoringDevices:`. Other controllers in this
  // codebase use singular class names, which is why this one is the odd one out.
  MONITORING_DEVICE: ':MonitoringDevices:',
  PROCESS_PARAMETER: ':ProcessParameter:',
  CALIBRATION_RECORD: ':CalibrationRecord:',
  DEVICE_POLLUTANT_CAPABILITY: ':DevicePollutantCapability:',
  SITE: ':Site:',
  INSTALLATION: ':Installation:',
  PERMIT: ':Permit:',
  EMISSION_SOURCE: ':EmissionSource:',
  NOTIFICATION_SUBSCRIPTION: ':NotificationSubscription:',
} as const

export type Permission = (typeof PERM)[keyof typeof PERM]

export const PERM_LABELS: Record<Permission, string> = {
  [PERM.MEASUREMENT]: 'Measurements',
  [PERM.COMPLIANCE_EVENT]: 'Compliance events',
  [PERM.COMPLIANCE_AUDIT]: 'Compliance audits',
  [PERM.MONITORING_DEVICE]: 'Monitoring devices',
  [PERM.PROCESS_PARAMETER]: 'Process parameters',
  [PERM.CALIBRATION_RECORD]: 'Calibration records',
  [PERM.DEVICE_POLLUTANT_CAPABILITY]: 'Device pollutant capability',
  [PERM.SITE]: 'Sites',
  [PERM.INSTALLATION]: 'Installations',
  [PERM.PERMIT]: 'Permits',
  [PERM.EMISSION_SOURCE]: 'Emission sources',
  [PERM.NOTIFICATION_SUBSCRIPTION]: 'Notification subscriptions',
}

// Fallback to raw claim for anything not in PERM_LABELS — e.g. a permission that exists
// on the backend but hasn't been added to the registry yet. Better to show ":NewThing:"
// than to drop it from the UI silently.
export const labelForPermission = (claim: string): string =>
  PERM_LABELS[claim as Permission] ?? claim

export const ROLES = {
  SUPER_ADMIN: 'superAdmin',
  ADMIN: 'admin',
} as const

export type Role = (typeof ROLES)[keyof typeof ROLES]

export const SUPER_ADMIN_ROLE = ROLES.SUPER_ADMIN
export const ADMIN_ROLE = ROLES.ADMIN

export interface AuthorizableRoute {
  readonly routeKey: string
  readonly areaName: string
  readonly controllerName: string
  readonly actionName: string
  readonly controllerDescription?: string
}

// Exact match (case-insensitive) — mirrors DynamicPermissionService.CanAccess on the backend
// which uses string.Equals(..., OrdinalIgnoreCase). Any wildcard logic here only invites the
// kind of subtle "almost-matches" bug we just fixed.
export const matchesPermission = (claim: string, required: string): boolean =>
  claim.toLowerCase() === required.toLowerCase()
