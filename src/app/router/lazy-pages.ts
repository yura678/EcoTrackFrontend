import { lazy } from 'react'

// Lazy-loaded page components. Kept in a dedicated module so `routes.tsx` exports nothing but
// component-valued bindings — that's what react-refresh/only-export-components requires for
// Fast Refresh to work on the routes file itself.

export const LoginPage = lazy(() => import('@features/auth/pages/LoginPage'))
export const RequestCodePage = lazy(() => import('@features/auth/pages/RequestCodePage'))
export const VerifyCodePage = lazy(() => import('@features/auth/pages/VerifyCodePage'))
export const RegisterEnterprisePage = lazy(() => import('@features/auth/pages/RegisterEnterprisePage'))
export const ForgotPasswordPage = lazy(() => import('@features/auth/pages/ForgotPasswordPage'))
export const ResetPasswordPage = lazy(() => import('@features/auth/pages/ResetPasswordPage'))
export const JoinPage = lazy(() => import('@features/users/pages/JoinPage'))

export const DashboardPage = lazy(() => import('@features/dashboard/pages/DashboardPage'))
export const ProfilePage = lazy(() => import('@features/profile/pages/ProfilePage'))

export const HeatmapPage = lazy(() => import('@features/measurements/pages/HeatmapPage'))
export const MeasurementsListPage = lazy(() => import('@features/measurements/pages/MeasurementsListPage'))

export const AuditsPage = lazy(() => import('@features/compliance-audits/pages/AuditsPage'))

export const SitesPage = lazy(() => import('@features/sites/pages/SitesPage'))
export const SiteDetailsPage = lazy(() => import('@features/sites/pages/SiteDetailsPage'))

export const InstallationsPage = lazy(() => import('@features/installations/pages/InstallationsPage'))
export const InstallationDetailsPage = lazy(() => import('@features/installations/pages/InstallationDetailsPage'))

export const SectorsPage = lazy(() => import('@features/sectors/pages/SectorsPage'))
export const IedCategoriesPage = lazy(() => import('@features/ied-categories/pages/IedCategoriesPage'))

export const EmissionSourcesPage = lazy(() => import('@features/emission-sources/pages/EmissionSourcesPage'))
export const EmissionSourceDetailsPage = lazy(() => import('@features/emission-sources/pages/EmissionSourceDetailsPage'))
export const PollutantsPage = lazy(() => import('@features/pollutants/pages/PollutantsPage'))
export const MeasureUnitsPage = lazy(() => import('@features/measure-units/pages/MeasureUnitsPage'))

export const DevicesPage = lazy(() => import('@features/monitoring-devices/pages/DevicesPage'))
export const DeviceDetailsPage = lazy(() => import('@features/monitoring-devices/pages/DeviceDetailsPage'))
export const ProcessParametersPage = lazy(() => import('@features/process-parameters/pages/ProcessParametersPage'))

export const PermitsPage = lazy(() => import('@features/permits/pages/PermitsPage'))
export const PermitDetailsPage = lazy(() => import('@features/permits/pages/PermitDetailsPage'))
export const SubscriptionsPage = lazy(() => import('@features/notification-subscriptions/pages/SubscriptionsPage'))
export const NotificationsInboxPage = lazy(() => import('@features/notifications/pages/NotificationsInboxPage'))

export const UsersPage = lazy(() => import('@features/users/pages/UsersPage'))
export const RolesPage = lazy(() => import('@features/roles/pages/RolesPage'))
export const AuthorizableRoutesPage = lazy(() => import('@features/roles/pages/AuthorizableRoutesPage'))
export const EnterprisesPage = lazy(() => import('@features/enterprise/pages/EnterprisesPage'))
export const AuditLogPage = lazy(() => import('@features/admin-audit-log/pages/AuditLogPage'))
