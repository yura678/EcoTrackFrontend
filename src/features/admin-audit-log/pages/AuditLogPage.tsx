import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { format } from 'date-fns'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import {
  AUDIT_ACTIONS,
  AUDIT_ACTION_META,
  AUDIT_TARGET_TYPES,
  isKnownAuditAction,
  isKnownAuditTargetType,
} from '@domain/admin'
import type { AdminAuditLog } from '@domain/admin'
import { PageHeader } from '@/shared/layout/PageHeader'
import { DataTable, type ColumnDef } from '@/shared/tables/DataTable'
import { DataTablePagination } from '@/shared/tables/DataTablePagination'
import { Label } from '@/shared/ui/label'
import { Badge } from '@/shared/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select'
import { AuditDetailsCell } from '../components/AuditDetailsCell'
import { AuditTargetCell } from '../components/AuditTargetCell'

const PAGE_SIZE = 25
const ANY = '__any__'

const columns: readonly ColumnDef<AdminAuditLog>[] = [
  {
    key: 'time',
    header: 'When',
    cell: (l) => format(l.occurredAt, 'yyyy-MM-dd HH:mm:ss'),
    width: '180px',
  },
  { key: 'actor', header: 'Actor', cell: (l) => l.actorEmail, width: '220px' },
  {
    key: 'actorRole',
    header: 'Actor role',
    cell: (l) =>
      l.actorRole ? (
        <Badge variant={l.actorRole === 'superAdmin' ? 'destructive' : 'default'}>
          {l.actorRole}
        </Badge>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
    width: '130px',
  },
  {
    key: 'action',
    header: 'Action',
    cell: (l) => {
      const meta = AUDIT_ACTION_META[l.action]
      return meta ? (
        <Badge variant={meta.variant}>{meta.label}</Badge>
      ) : (
        <Badge variant="secondary">{l.action}</Badge>
      )
    },
    width: '180px',
  },
  {
    key: 'target',
    header: 'Target',
    cell: (l) => (
      <AuditTargetCell
        targetType={l.targetType}
        targetLabel={l.targetLabel}
        targetId={l.targetId}
      />
    ),
    width: '260px',
  },
  {
    key: 'details',
    header: 'Details',
    cell: (l) => <AuditDetailsCell action={l.action} details={l.details} />,
  },
]

export default function AuditLogPage() {
  const [params, setParams] = useSearchParams()
  const page = Number(params.get('page') ?? '1')
  const rawAction = params.get('action') ?? ''
  const rawTargetType = params.get('targetType') ?? ''
  const action = isKnownAuditAction(rawAction) ? rawAction : ''
  const targetType = isKnownAuditTargetType(rawTargetType) ? rawTargetType : ''

  const fetch = useUseCase((c) => c.adminAuditLogRepository.getPage)
  const query = useQuery({
    queryKey: ['admin-audit', { page, action, targetType }],
    queryFn: async () =>
      R.getOrThrow(
        await fetch({
          action: action || undefined,
          targetType: targetType || undefined,
          page,
          pageSize: PAGE_SIZE,
        }),
      ),
    staleTime: 15_000,
  })

  const updateFilter = (key: 'action' | 'targetType', value: string) => {
    const next = new URLSearchParams(params)
    if (value && value !== ANY) {
      next.set(key, value)
    } else {
      next.delete(key)
    }
    next.set('page', '1')
    setParams(next, { replace: true })
  }

  return (
    <>
      <PageHeader title="Audit log" description="Administrative actions across the platform" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 max-w-2xl mb-4">
        <div className="space-y-1">
          <Label>Action</Label>
          <Select
            value={action || ANY}
            onValueChange={(v) => updateFilter('action', v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="All actions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All actions</SelectItem>
              {AUDIT_ACTIONS.map((a) => (
                <SelectItem key={a} value={a}>
                  {AUDIT_ACTION_META[a].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Target type</Label>
          <Select
            value={targetType || ANY}
            onValueChange={(v) => updateFilter('targetType', v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="All target types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All target types</SelectItem>
              {AUDIT_TARGET_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <DataTable
        columns={columns}
        rows={query.data?.items}
        isLoading={query.isLoading}
        rowKey={(l) => l.id}
      />
      {query.data ? (
        <DataTablePagination
          page={query.data.page}
          pageSize={query.data.pageSize}
          totalCount={query.data.totalCount}
          onPageChange={(p) => {
            const next = new URLSearchParams(params)
            next.set('page', String(p))
            setParams(next, { replace: true })
          }}
        />
      ) : null}
    </>
  )
}
