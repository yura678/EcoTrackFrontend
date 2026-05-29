import type { ReactNode } from 'react'
import { useAuthStatus, useIsSuperAdmin } from '@stores/session.store'
import { ForbiddenState } from '@/shared/feedback/ForbiddenState'
import { LoadingState } from '@/shared/feedback/LoadingState'

interface Props {
  readonly children?: ReactNode
}

// SuperAdmin lives outside any enterprise context, so they should not reach tenant-scoped
// reference catalogs or dashboards. Used as a defense-in-depth guard alongside the Sidebar
// allowlist for routes that have no permission gate of their own (Dashboard, Sectors,
// IED categories, Pollutants, Measure units).
export const RequireNotSuperAdmin = ({ children }: Props) => {
  const status = useAuthStatus()
  const isSuperAdmin = useIsSuperAdmin()
  if (status === 'loading') return <LoadingState />
  if (isSuperAdmin) return <ForbiddenState />
  return <>{children}</>
}
