import { NavLink } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import {
  Activity,
  Building2,
  FlaskConical,
  Gauge,
  LayoutDashboard,
  Leaf,
  MapPinned,
  Map,
  Radio,
  Ruler,
  ScrollText,
  Sliders,
  UserCog,
  UsersRound,
  Wrench,
  Bell,
  BellRing,
  FileSignature,
} from 'lucide-react'
import { PERM, ROLES } from '@domain/auth'
// Sidebar is app-level chrome (nav + role/permission gates) that doesn't fit the "generic
// primitive" contract of shared/. Relocating to app/router/layouts/ would be cleaner — until
// then, suppress the architectural lint rule here.
/* eslint-disable no-restricted-imports */
import {
  useAuthStatus,
  useHasAnyRole,
  useHasPermission,
  useIsSuperAdmin,
} from '@stores/session.store'
import { useUiStore } from '@stores/ui.store'
/* eslint-enable no-restricted-imports */
import { Skeleton } from '@/shared/ui/skeleton'
import { cn } from '@/shared/lib/cn'

interface NavItem {
  readonly to: string
  readonly label: string
  readonly icon: LucideIcon
  readonly permission?: string
  readonly anyRole?: readonly string[]
}

const MAIN: readonly NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/heatmap', label: 'Heatmap', icon: Map, permission: PERM.MEASUREMENT },
  { to: '/measurements', label: 'Measurements', icon: Gauge, permission: PERM.MEASUREMENT },
  { to: '/compliance/audits', label: 'Compliance audits', icon: ScrollText, permission: PERM.COMPLIANCE_AUDIT },
]

const ASSETS: readonly NavItem[] = [
  { to: '/sites', label: 'Sites', icon: MapPinned, permission: PERM.SITE },
  { to: '/installations', label: 'Installations', icon: Building2, permission: PERM.INSTALLATION },
  // Sectors / IED categories are reference catalogs — backend [Authorize] only, no permission gate.
  { to: '/sectors', label: 'Sectors', icon: Sliders },
  { to: '/ied-categories', label: 'IED categories', icon: Leaf },
  { to: '/permits', label: 'Permits', icon: FileSignature, permission: PERM.PERMIT },
]

const EMISSIONS: readonly NavItem[] = [
  { to: '/emission-sources', label: 'Emission sources', icon: Radio, permission: PERM.EMISSION_SOURCE },
  // Pollutants / Measure units are reference catalogs — backend [Authorize] only, no permission gate.
  { to: '/pollutants', label: 'Pollutants', icon: FlaskConical },
  { to: '/measure-units', label: 'Measure units', icon: Ruler },
]

const MONITORING: readonly NavItem[] = [
  { to: '/devices', label: 'Devices', icon: Wrench, permission: PERM.MONITORING_DEVICE },
  { to: '/process-parameters', label: 'Process parameters', icon: Activity, permission: PERM.PROCESS_PARAMETER },
  { to: '/notifications', label: 'Notifications', icon: Bell, permission: PERM.COMPLIANCE_EVENT },
  { to: '/notifications/subscriptions', label: 'Subscriptions', icon: BellRing, permission: PERM.COMPLIANCE_EVENT },
]

const ADMIN: readonly NavItem[] = [
  { to: '/admin/users', label: 'Users', icon: UsersRound, anyRole: [ROLES.ADMIN, ROLES.SUPER_ADMIN] },
  { to: '/admin/roles', label: 'Roles', icon: UserCog, anyRole: [ROLES.ADMIN, ROLES.SUPER_ADMIN] },
  { to: '/admin/enterprises', label: 'Enterprises', icon: Building2, anyRole: [ROLES.SUPER_ADMIN] },
  { to: '/admin/audit-log', label: 'Audit log', icon: ScrollText, anyRole: [ROLES.ADMIN, ROLES.SUPER_ADMIN] },
]

interface Section {
  readonly title: string
  readonly items: readonly NavItem[]
}
const SECTIONS: readonly Section[] = [
  { title: 'Main', items: MAIN },
  { title: 'Assets', items: ASSETS },
  { title: 'Emissions', items: EMISSIONS },
  { title: 'Monitoring', items: MONITORING },
  { title: 'Administration', items: ADMIN },
]

// SuperAdmin operates outside any enterprise context, so they only need access to the
// cross-tenant management screens. Everything else is hidden — backend bypass remains
// for now, this is a UI-only scope restriction.
const SUPER_ADMIN_ALLOWED_PATHS: ReadonlySet<string> = new Set([
  '/admin/users',
  '/admin/roles',
  '/admin/enterprises',
  '/admin/audit-log',
])

const SidebarItemView = ({ item }: { item: NavItem }) => {
  const hasPerm = useHasPermission(item.permission ?? '')
  const hasRole = useHasAnyRole(item.anyRole ?? [])
  if (item.permission && !hasPerm) return null
  if (item.anyRole && !hasRole) return null
  const Icon = item.icon
  return (
    <li>
      <NavLink
        to={item.to}
        className={({ isActive }) =>
          cn(
            'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
            isActive
              ? 'bg-sidebar-accent text-sidebar-accent-foreground'
              : 'hover:bg-sidebar-accent/50 text-sidebar-foreground/80',
          )
        }
      >
        <Icon className="size-4" /> <span>{item.label}</span>
      </NavLink>
    </li>
  )
}

const SidebarSection = ({ title, items }: Section) => {
  const isSuperAdmin = useIsSuperAdmin()
  // Filter out items not in the SuperAdmin allowlist so sections that become entirely
  // empty (Main / Assets / Emissions / Monitoring for SuperAdmin) don't render a stray
  // section header.
  const visibleItems = isSuperAdmin
    ? items.filter((i) => SUPER_ADMIN_ALLOWED_PATHS.has(i.to))
    : items
  if (visibleItems.length === 0) return null
  return (
    <div className="mb-4">
      <div className="px-3 mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </div>
      <ul className="space-y-0.5">
        {visibleItems.map((i) => (
          <SidebarItemView key={i.to} item={i} />
        ))}
      </ul>
    </div>
  )
}

const SidebarLoadingSkeleton = () => (
  <div className="p-2 space-y-2">
    {Array.from({ length: 8 }).map((_, i) => (
      <Skeleton key={i} className="h-8 w-full" />
    ))}
  </div>
)

export const Sidebar = () => {
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  const status = useAuthStatus()
  return (
    <aside
      className={cn(
        'border-r bg-sidebar text-sidebar-foreground transition-[width] duration-200 overflow-y-auto',
        collapsed ? 'w-0 hidden md:hidden' : 'w-64',
      )}
    >
      <div className="px-4 py-4 border-b">
        <div className="flex items-center gap-2 font-semibold">
          <Leaf className="size-5 text-primary" /> EcoTrack
        </div>
      </div>
      <nav className="p-2">
        {status === 'loading' ? (
          <SidebarLoadingSkeleton />
        ) : (
          SECTIONS.map((s) => <SidebarSection key={s.title} title={s.title} items={s.items} />)
        )}
      </nav>
    </aside>
  )
}
