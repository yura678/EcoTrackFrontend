import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import type { AuthorizableRoute } from '@domain/auth'

const columns: readonly ColumnDef<AuthorizableRoute>[] = [
  { key: 'area', header: 'Area', cell: (r) => r.areaName || '—', width: '160px' },
  { key: 'controller', header: 'Controller', cell: (r) => r.controllerName, width: '200px' },
  { key: 'action', header: 'Action', cell: (r) => r.actionName, width: '160px' },
  {
    key: 'key',
    header: 'Permission key',
    cell: (r) => <span className="font-mono text-xs">{r.routeKey}</span>,
  },
  { key: 'description', header: 'Description', cell: (r) => r.controllerDescription ?? '—' },
]

export default function AuthorizableRoutesPage() {
  const fetch = useUseCase((c) => c.rolesRepository.getAuthorizableRoutes)
  const { data, isLoading } = useQuery({
    queryKey: ['roles', 'authorizable-routes'],
    queryFn: async () => R.getOrThrow(await fetch()),
    staleTime: 5 * 60_000,
  })
  return (
    <>
      <PageHeader
        title="Authorizable routes"
        description="Complete manifest of controllers that support dynamic permissions"
      />
      <DataTable columns={columns} rows={data} isLoading={isLoading} rowKey={(r) => r.routeKey} />
    </>
  )
}
