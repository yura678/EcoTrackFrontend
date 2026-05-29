import { type RouteObject } from 'react-router-dom'
import { AuthLayout } from './layouts/AuthLayout'
import { AppLayout } from './layouts/AppLayout'
import { RequireAuth } from './guards/RequireAuth'
import { RequirePermission } from './guards/RequirePermission'
import { RequireRole } from './guards/RequireRole'
import { RequireNotSuperAdmin } from './guards/RequireNotSuperAdmin'
import { RootRedirect } from './RootRedirect'
import { NotFoundPage } from '@/shared/feedback/NotFoundPage'
import { RouteErrorBoundary } from '@/shared/feedback/ErrorBoundary'
import { PERM, ROLES } from '@domain/auth'
import {
  AuditLogPage,
  AuditsPage,
  AuthorizableRoutesPage,
  DashboardPage,
  DeviceDetailsPage,
  DevicesPage,
  EmissionSourceDetailsPage,
  EmissionSourcesPage,
  EnterprisesPage,
  ForgotPasswordPage,
  HeatmapPage,
  IedCategoriesPage,
  InstallationDetailsPage,
  InstallationsPage,
  JoinPage,
  LoginPage,
  MeasureUnitsPage,
  MeasurementsListPage,
  NotificationsInboxPage,
  PermitDetailsPage,
  PermitsPage,
  PollutantsPage,
  ProcessParametersPage,
  ProfilePage,
  RegisterEnterprisePage,
  RequestCodePage,
  ResetPasswordPage,
  RolesPage,
  SectorsPage,
  SiteDetailsPage,
  SitesPage,
  SubscriptionsPage,
  UsersPage,
  VerifyCodePage,
} from './lazy-pages'

const gate = (permission: string, Element: React.ComponentType): React.ReactElement => (
  <RequirePermission permission={permission}>
    <Element />
  </RequirePermission>
)

const role = (anyOf: readonly string[], Element: React.ComponentType): React.ReactElement => (
  <RequireRole anyOf={anyOf}>
    <Element />
  </RequireRole>
)

const tenant = (Element: React.ComponentType): React.ReactElement => (
  <RequireNotSuperAdmin>
    <Element />
  </RequireNotSuperAdmin>
)

export const routes: RouteObject[] = [
  {
    element: <AuthLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/login/code', element: <RequestCodePage /> },
      { path: '/login/verify', element: <VerifyCodePage /> },
      { path: '/register', element: <RegisterEnterprisePage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
      { path: '/join', element: <JoinPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <RootRedirect /> },
          { path: '/dashboard', element: tenant(DashboardPage) },
          { path: '/profile', element: <ProfilePage /> },

          { path: '/heatmap', element: gate(PERM.MEASUREMENT, HeatmapPage) },
          { path: '/measurements', element: gate(PERM.MEASUREMENT, MeasurementsListPage) },

          { path: '/compliance/audits', element: gate(PERM.COMPLIANCE_AUDIT, AuditsPage) },

          { path: '/sites', element: gate(PERM.SITE, SitesPage) },
          { path: '/sites/:id', element: gate(PERM.SITE, SiteDetailsPage) },

          { path: '/installations', element: gate(PERM.INSTALLATION, InstallationsPage) },
          { path: '/installations/:id', element: gate(PERM.INSTALLATION, InstallationDetailsPage) },

          // Reference catalogs — backend gates with [Authorize] only (any authenticated user),
          // so the routes inherit RequireAuth from the parent and don't need RequirePermission.
          // SuperAdmin is still blocked client-side: these screens are tenant-scoped data they
          // have no business browsing.
          { path: '/sectors', element: tenant(SectorsPage) },
          { path: '/ied-categories', element: tenant(IedCategoriesPage) },
          { path: '/pollutants', element: tenant(PollutantsPage) },
          { path: '/measure-units', element: tenant(MeasureUnitsPage) },

          { path: '/permits', element: gate(PERM.PERMIT, PermitsPage) },
          { path: '/permits/:id', element: gate(PERM.PERMIT, PermitDetailsPage) },

          { path: '/emission-sources', element: gate(PERM.EMISSION_SOURCE, EmissionSourcesPage) },
          { path: '/emission-sources/:id', element: gate(PERM.EMISSION_SOURCE, EmissionSourceDetailsPage) },

          { path: '/devices', element: gate(PERM.MONITORING_DEVICE, DevicesPage) },
          { path: '/devices/:id', element: gate(PERM.MONITORING_DEVICE, DeviceDetailsPage) },
          { path: '/process-parameters', element: gate(PERM.PROCESS_PARAMETER, ProcessParametersPage) },

          // Inbox of live compliance events (SignalR-driven). Subscriptions config moved to
          // a sub-route reachable from the inbox PageHeader.
          { path: '/notifications', element: gate(PERM.COMPLIANCE_EVENT, NotificationsInboxPage) },
          { path: '/notifications/subscriptions', element: gate(PERM.NOTIFICATION_SUBSCRIPTION, SubscriptionsPage) },

          { path: '/admin/users', element: role([ROLES.ADMIN, ROLES.SUPER_ADMIN], UsersPage) },
          { path: '/admin/roles', element: role([ROLES.ADMIN, ROLES.SUPER_ADMIN], RolesPage) },
          { path: '/admin/roles/authorizable-routes', element: role([ROLES.ADMIN, ROLES.SUPER_ADMIN], AuthorizableRoutesPage) },
          { path: '/admin/enterprises', element: role([ROLES.SUPER_ADMIN], EnterprisesPage) },
          { path: '/admin/audit-log', element: role([ROLES.ADMIN, ROLES.SUPER_ADMIN], AuditLogPage) },

          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]
