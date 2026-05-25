import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Building2, History, Key, ShieldCheck, User } from 'lucide-react'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { ROLES } from '@domain/auth'
import { useHasAnyRole } from '@stores/session.store'
import { PageHeader } from '@/shared/layout/PageHeader'
import { LoadingState } from '@/shared/feedback/LoadingState'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { OverviewTab } from '../components/OverviewTab'
import { SecurityTab } from '../components/SecurityTab'
import { SessionsTab } from '../components/SessionsTab'
import { HistoryTab } from '../components/HistoryTab'
import { MyEnterpriseTab } from '../components/MyEnterpriseTab'

type TabKey = 'overview' | 'security' | 'sessions' | 'history' | 'enterprise'
const TABS: readonly TabKey[] = ['overview', 'security', 'sessions', 'history', 'enterprise']
const isTabKey = (v: string | null): v is TabKey => v !== null && (TABS as readonly string[]).includes(v)

export default function ProfilePage() {
  const [params, setParams] = useSearchParams()
  // SuperAdmin operates outside any enterprise context, so "My Enterprise" has no payload
  // for them — the GET would 404. The tab is only meaningful to tenant admins.
  const canManageEnterprise = useHasAnyRole([ROLES.ADMIN])
  const requestedTab: TabKey = isTabKey(params.get('tab')) ? (params.get('tab') as TabKey) : 'overview'
  // If a non-admin lands on ?tab=enterprise (shared link, old bookmark), fall back to Overview
  // instead of rendering an empty tab.
  const active: TabKey =
    requestedTab === 'enterprise' && !canManageEnterprise ? 'overview' : requestedTab

  const setTab = (next: string) => {
    const nextParams = new URLSearchParams(params)
    if (next === 'overview') nextParams.delete('tab')
    else nextParams.set('tab', next)
    setParams(nextParams, { replace: true })
  }

  const fetch = useUseCase((c) => c.profileRepository.getMyProfile)
  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile', 'me'],
    queryFn: async () => R.getOrThrow(await fetch()),
  })

  return (
    <>
      <PageHeader title="Profile" description={profile?.email} />
      {isLoading || !profile ? (
        <LoadingState />
      ) : (
        <Tabs value={active} onValueChange={setTab} className="w-full">
          <TabsList>
            <TabsTrigger value="overview">
              <User className="mr-2 size-4" /> Overview
            </TabsTrigger>
            <TabsTrigger value="security">
              <Key className="mr-2 size-4" /> Security
            </TabsTrigger>
            <TabsTrigger value="sessions">
              <ShieldCheck className="mr-2 size-4" /> Sessions
            </TabsTrigger>
            <TabsTrigger value="history">
              <History className="mr-2 size-4" /> History
            </TabsTrigger>
            {canManageEnterprise ? (
              <TabsTrigger value="enterprise">
                <Building2 className="mr-2 size-4" /> Enterprise
              </TabsTrigger>
            ) : null}
          </TabsList>
          <TabsContent value="overview" className="mt-4">
            <OverviewTab profile={profile} />
          </TabsContent>
          <TabsContent value="security" className="mt-4">
            <SecurityTab />
          </TabsContent>
          <TabsContent value="sessions" className="mt-4">
            <SessionsTab />
          </TabsContent>
          <TabsContent value="history" className="mt-4">
            <HistoryTab />
          </TabsContent>
          {canManageEnterprise ? (
            <TabsContent value="enterprise" className="mt-4">
              <MyEnterpriseTab />
            </TabsContent>
          ) : null}
        </Tabs>
      )}
    </>
  )
}
