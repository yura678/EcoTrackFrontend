import type { PageResult } from '@domain/shared'
import type { PageResultDto } from '@infrastructure/dtos/common.dto'

export const toPageResult = <Dto, Domain>(
  dto: PageResultDto<Dto>,
  mapItem: (d: Dto) => Domain,
): PageResult<Domain> => ({
  items: dto.items.map(mapItem),
  totalCount: dto.totalCount,
  page: dto.page,
  pageSize: dto.pageSize,
})
