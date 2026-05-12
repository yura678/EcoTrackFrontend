export const pollutantKeys = {
  all: ['pollutant'] as const,
  list: ['pollutant', 'list'] as const,
  byId: (id: string) => ['pollutant', 'byId', id] as const,
}

export const measureUnitKeys = {
  all: ['measure-unit'] as const,
  list: ['measure-unit', 'list'] as const,
  byId: (id: string) => ['measure-unit', 'byId', id] as const,
}
