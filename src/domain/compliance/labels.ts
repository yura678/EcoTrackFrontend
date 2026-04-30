import type {
  AveragingWindow,
  ComplianceEventStatus,
  ComplianceEventType,
  DeviceStatusKind,
  EmissionSourceKind,
  LimitTypeKind,
  MeasurementQuality,
  MonitoringDeviceType,
  ResolutionReason,
} from './compliance-event'

export const COMPLIANCE_EVENT_TYPE_LABELS: Record<ComplianceEventType, string> = {
  LimitExceedance: 'Limit exceedance',
  DataAvailabilityLoss: 'Data availability loss',
  DeviceOffline: 'Device offline',
  CalibrationFailure: 'Calibration failure',
  MissingMeasurement: 'Missing measurement',
  OutOfRangeReading: 'Out-of-range reading',
  UnenforceableLimit: 'Unenforceable limit',
}

export const COMPLIANCE_EVENT_STATUS_LABELS: Record<ComplianceEventStatus, string> = {
  Open: 'Open',
  Investigating: 'Investigating',
  Closed: 'Closed',
}

export const RESOLUTION_REASON_LABELS: Record<ResolutionReason, string> = {
  SensorFault: 'Sensor fault',
  DataGap: 'Data gap',
  TrueExceedance: 'True exceedance',
  OperatorAction: 'Operator action',
  Other: 'Other',
}

export const AVERAGING_WINDOW_LABELS: Record<AveragingWindow, string> = {
  Minute1: '1-minute',
  Minute10: '10-minute',
  HalfHour: 'Half-hour',
  Hour1: '1-hour',
  Hour24: '24-hour',
  Month1: 'Monthly',
  Year1: 'Annual',
}

export const LIMIT_TYPE_LABELS: Record<LimitTypeKind, string> = {
  Concentration: 'Concentration',
  MassFlow: 'Mass flow',
  AnnualLoad: 'Annual load',
}

export const DEVICE_STATUS_LABELS: Record<DeviceStatusKind, string> = {
  Operational: 'Operational',
  Offline: 'Offline',
  Maintenance: 'Maintenance',
  Decommissioned: 'Decommissioned',
}

export const MONITORING_DEVICE_TYPE_LABELS: Record<MonitoringDeviceType, string> = {
  CEMS: 'CEMS',
  Sampler: 'Sampler',
  FlowMeter: 'Flow meter',
}

export const MEASUREMENT_QUALITY_LABELS: Record<MeasurementQuality, string> = {
  Valid: 'Valid',
  Calibration: 'Calibration',
  Maintenance: 'Maintenance',
  Invalid: 'Invalid',
  Substituted: 'Substituted',
  Missing: 'Missing',
}

export const EMISSION_SOURCE_KIND_LABELS: Record<EmissionSourceKind, string> = {
  Air: 'Air',
  Water: 'Water',
  Unknown: 'Unknown',
}
