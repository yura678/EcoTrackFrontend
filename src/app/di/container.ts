import type { AuthRepository } from '@application/auth/ports/AuthRepository'
import type { TokenStorage } from '@application/auth/ports/TokenStorage'
import type { ProfileRepository } from '@application/profile/ports/ProfileRepository'
import type { UsersRepository } from '@application/users/ports/UsersRepository'
import type { RolesRepository } from '@application/roles/ports/RolesRepository'
import type { EnterpriseRepository } from '@application/enterprise/ports/EnterpriseRepository'
import type { SiteRepository } from '@application/site/ports/SiteRepository'
import type { InstallationRepository } from '@application/installation/ports/InstallationRepository'
import type { SectorRepository } from '@application/sector/ports/SectorRepository'
import type { IedCategoryRepository } from '@application/ied-category/ports/IedCategoryRepository'
import type { EmissionSourceRepository } from '@application/emission-source/ports/EmissionSourceRepository'
import type { PollutantRepository } from '@application/pollutant/ports/PollutantRepository'
import type { MeasureUnitRepository } from '@application/measure-unit/ports/MeasureUnitRepository'
import type { MonitoringDeviceRepository } from '@application/monitoring-device/ports/MonitoringDeviceRepository'
import type { DevicePollutantCapabilityRepository } from '@application/device-pollutant-capability/ports/DevicePollutantCapabilityRepository'
import type { CalibrationRecordRepository } from '@application/calibration-record/ports/CalibrationRecordRepository'
import type { ProcessParameterRepository } from '@application/process-parameter/ports/ProcessParameterRepository'
import type { MeasurementRepository } from '@application/measurement/ports/MeasurementRepository'
import type { ComplianceRepository } from '@application/compliance/ports/ComplianceRepository'
import type { PermitRepository } from '@application/permit/ports/PermitRepository'
import type { NotificationSubscriptionRepository } from '@application/notification-subscription/ports/NotificationSubscriptionRepository'
import type { AdminAuditLogRepository } from '@application/admin-audit-log/ports/AdminAuditLogRepository'

import { authRepository } from '@infrastructure/repositories/auth.repository'
import { tokenStorage } from '@infrastructure/storage/in-memory-token.storage'
import { profileRepository } from '@infrastructure/repositories/profile.repository'
import { usersRepository } from '@infrastructure/repositories/users.repository'
import { rolesRepository } from '@infrastructure/repositories/roles.repository'
import { enterpriseRepository } from '@infrastructure/repositories/enterprise.repository'
import { siteRepository } from '@infrastructure/repositories/site.repository'
import { installationRepository } from '@infrastructure/repositories/installation.repository'
import { sectorRepository } from '@infrastructure/repositories/sector.repository'
import { iedCategoryRepository } from '@infrastructure/repositories/ied-category.repository'
import { emissionSourceRepository } from '@infrastructure/repositories/emission-source.repository'
import { pollutantRepository } from '@infrastructure/repositories/pollutant.repository'
import { measureUnitRepository } from '@infrastructure/repositories/measure-unit.repository'
import { monitoringDeviceRepository } from '@infrastructure/repositories/monitoring-device.repository'
import { devicePollutantCapabilityRepository } from '@infrastructure/repositories/device-pollutant-capability.repository'
import { calibrationRecordRepository } from '@infrastructure/repositories/calibration-record.repository'
import { processParameterRepository } from '@infrastructure/repositories/process-parameter.repository'
import { measurementRepository } from '@infrastructure/repositories/measurement.repository'
import { complianceRepository } from '@infrastructure/repositories/compliance.repository'
import { permitRepository } from '@infrastructure/repositories/permit.repository'
import { notificationSubscriptionRepository } from '@infrastructure/repositories/notification-subscription.repository'
import { adminAuditLogRepository } from '@infrastructure/repositories/admin-audit-log.repository'

export interface Container {
  readonly authRepository: AuthRepository
  readonly tokenStorage: TokenStorage
  readonly profileRepository: ProfileRepository
  readonly usersRepository: UsersRepository
  readonly rolesRepository: RolesRepository
  readonly enterpriseRepository: EnterpriseRepository
  readonly siteRepository: SiteRepository
  readonly installationRepository: InstallationRepository
  readonly sectorRepository: SectorRepository
  readonly iedCategoryRepository: IedCategoryRepository
  readonly emissionSourceRepository: EmissionSourceRepository
  readonly pollutantRepository: PollutantRepository
  readonly measureUnitRepository: MeasureUnitRepository
  readonly monitoringDeviceRepository: MonitoringDeviceRepository
  readonly devicePollutantCapabilityRepository: DevicePollutantCapabilityRepository
  readonly calibrationRecordRepository: CalibrationRecordRepository
  readonly processParameterRepository: ProcessParameterRepository
  readonly measurementRepository: MeasurementRepository
  readonly complianceRepository: ComplianceRepository
  readonly permitRepository: PermitRepository
  readonly notificationSubscriptionRepository: NotificationSubscriptionRepository
  readonly adminAuditLogRepository: AdminAuditLogRepository
}

export const container: Container = Object.freeze({
  authRepository,
  tokenStorage,
  profileRepository,
  usersRepository,
  rolesRepository,
  enterpriseRepository,
  siteRepository,
  installationRepository,
  sectorRepository,
  iedCategoryRepository,
  emissionSourceRepository,
  pollutantRepository,
  measureUnitRepository,
  monitoringDeviceRepository,
  devicePollutantCapabilityRepository,
  calibrationRecordRepository,
  processParameterRepository,
  measurementRepository,
  complianceRepository,
  permitRepository,
  notificationSubscriptionRepository,
  adminAuditLogRepository,
})

export const useUseCase = <T>(selector: (c: Container) => T): T => selector(container)
