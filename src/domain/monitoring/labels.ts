import type { ProcessParameterType } from './process-parameter'

export const PROCESS_PARAMETER_TYPE_LABELS: Record<ProcessParameterType, string> = {
  StackTemperature: 'Stack temperature',
  StackPressure: 'Stack pressure',
  O2Content: 'O₂ content',
  MoistureContent: 'Moisture content',
  VolumetricFlow: 'Volumetric flow',
  Velocity: 'Velocity',
}
