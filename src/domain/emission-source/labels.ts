// Enum unions + human labels for the measurement/pollutant catalogs. The backend serializes
// these enums as their string names (JsonStringEnumConverter), so the unions match those names.

export type MeasureUnitDimension =
  | 'Mass'
  | 'Time'
  | 'Length'
  | 'Temperature'
  | 'Volume'
  | 'VolumetricFlow'
  | 'MassConcentration'
  | 'MassFlow'
  | 'Pressure'
  | 'Dimensionless'

export const MEASURE_UNIT_DIMENSION_LABELS: Record<MeasureUnitDimension, string> = {
  Mass: 'Mass',
  Time: 'Time',
  Length: 'Length',
  Temperature: 'Temperature',
  Volume: 'Volume',
  VolumetricFlow: 'Volumetric flow',
  MassConcentration: 'Mass concentration',
  MassFlow: 'Mass flow',
  Pressure: 'Pressure',
  Dimensionless: 'Dimensionless',
}

export type PollutantCategory =
  | 'Gas'
  | 'ParticulateMatter'
  | 'HeavyMetal'
  | 'Voc'
  | 'Acid'
  | 'Inorganic'
  | 'Organic'
  | 'Other'

export const POLLUTANT_CATEGORY_LABELS: Record<PollutantCategory, string> = {
  Gas: 'Gas',
  ParticulateMatter: 'Particulate matter',
  HeavyMetal: 'Heavy metal',
  Voc: 'VOC',
  Acid: 'Acid',
  Inorganic: 'Inorganic',
  Organic: 'Organic',
  Other: 'Other',
}

export type PollutantMedia = 'Air' | 'Water' | 'Both'

export const POLLUTANT_MEDIA_LABELS: Record<PollutantMedia, string> = {
  Air: 'Air',
  Water: 'Water',
  Both: 'Air & water',
}
