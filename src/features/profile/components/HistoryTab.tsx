import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { LoginHistoryEntry, LoginOutcome } from '@domain/auth'
import { Badge } from '@/shared/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/shared/ui/tooltip'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { DataTablePagination } from '@/shared/tables/DataTablePagination'

const PAGE_SIZE = 20

const outcomeVariant = (outcome: LoginOutcome): 'default' | 'destructive' | 'secondary' | 'outline' => {
  if (outcome === 'Success') return 'secondary'
  if (outcome === 'EnterpriseNotApproved' || outcome === 'EmailNotConfirmed') return 'outline'
  return 'destructive'
}

const columns: readonly ColumnDef<LoginHistoryEntry>[] = [
  {
    key: 'when',
    header: 'When',
    cell: (e) => format(e.occurredAt, 'yyyy-MM-dd HH:mm:ss'),
    width: '180px',
  },
  {
    key: 'method',
    header: 'Method',
    cell: (e) => <Badge variant="outline">{e.method}</Badge>,
    width: '120px',
  },
  {
    key: 'outcome',
    header: 'Outcome',
    cell: (e) => <Badge variant={outcomeVariant(e.outcome)}>{e.outcome}</Badge>,
    width: '180px',
  },
  { key: 'ip', header: 'IP', cell: (e) => e.ipAddress ?? '—', width: '140px' },
  {
    key: 'ua',
    header: 'User agent',
    cell: (e) => {
      if (!e.userAgent) return '—'
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="block max-w-[320px] truncate text-muted-foreground cursor-help">
              {e.userAgent}
            </span>
          </TooltipTrigger>
          <TooltipContent side="left" className="max-w-md break-all">
            {e.userAgent}
          </TooltipContent>
        </Tooltip>
      )
    },
  },
]

export const HistoryTab = () => {
  const [page, setPage] = useState(1)
  const fetch = useUseCase((c) => c.profileRepository.getLoginHistory)
  const { data, isLoading } = useQuery({
    queryKey: ['profile', 'login-history', page],
    queryFn: async () => R.getOrThrow(await fetch({ page, pageSize: PAGE_SIZE })),
    placeholderData: (prev) => prev,
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Login history</CardTitle>
        <CardDescription>Successful and failed sign-in attempts on your account, newest first.</CardDescription>
      </CardHeader>
      <CardContent>
        <TooltipProvider delayDuration={150}>
          <DataTable
            columns={columns}
            rows={data?.items}
            isLoading={isLoading}
            rowKey={(e) => e.id}
            emptyTitle="No login attempts"
            emptyDescription="Login attempts will appear here as they happen."
          />
        </TooltipProvider>
        {data && data.totalCount > 0 ? (
          <DataTablePagination
            page={page}
            pageSize={PAGE_SIZE}
            totalCount={data.totalCount}
            onPageChange={setPage}
          />
        ) : null}
      </CardContent>
    </Card>
  )
}
