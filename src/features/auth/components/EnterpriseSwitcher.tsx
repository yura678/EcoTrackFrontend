import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronsUpDown, Check, Building2 } from 'lucide-react'
import { useState } from 'react'
import { useUseCase } from '@app/di/container'
import { getMembershipsQuery } from '@application/auth/queries/get-memberships.query'
import { switchEnterpriseCommand } from '@application/auth/commands/switch-enterprise.command'
import { Result as R } from '@domain/shared/result'
import { useSessionStore, useActiveEnterpriseId } from '@stores/session.store'
import { Button } from '@/shared/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/shared/ui/command'
import { cn } from '@/shared/lib/cn'
import { container } from '@app/di/container'
import { Id } from '@domain/shared/id'

export const EnterpriseSwitcher = () => {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const currentEnterpriseId = useActiveEnterpriseId()
  const fetchMemberships = useUseCase((c) => getMembershipsQuery(c.authRepository))
  const switchUseCase = useUseCase((c) => switchEnterpriseCommand(c.authRepository))

  const { data: memberships = [] } = useQuery({
    queryKey: ['auth', 'memberships'],
    queryFn: async () => R.getOrThrow(await fetchMemberships()),
  })

  const switchMutation = useMutation({
    mutationFn: async (enterpriseId: string) =>
      R.getOrThrow(await switchUseCase(Id<'Enterprise'>(enterpriseId))),
    onSuccess: (session) => {
      // Token storage first so the very next API call (queryClient refetch triggered by
      // resetQueries below) carries the new bearer. Then session store so guards/selectors
      // react. Finally resetQueries: clears every cached query AND eagerly refetches the
      // active observers with the new token — removeQueries alone leaves observers stuck
      // on `undefined`, and invalidate alone would briefly flash A's data while B's
      // refetch is in flight.
      container.tokenStorage.setAccessToken(session.token.token, session.token.expiresAt)
      container.tokenStorage.setRefreshToken(session.token.refreshToken)
      useSessionStore.getState().setSession(session.token, session.profile)
      void qc.resetQueries()
      setOpen(false)
    },
  })

  const current = memberships.find((m) => m.enterpriseId === currentEnterpriseId)

  if (memberships.length === 0) return null

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={open} className="w-[260px] justify-between">
          <Building2 className="mr-2 size-4" />
          <span className="truncate">{current?.enterpriseName ?? 'Select enterprise…'}</span>
          <ChevronsUpDown className="ml-auto size-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[260px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search enterprise…" />
          <CommandList>
            <CommandEmpty>No memberships</CommandEmpty>
            <CommandGroup>
              {memberships.map((m) => (
                <CommandItem
                  key={m.enterpriseId}
                  value={m.enterpriseName}
                  onSelect={() => switchMutation.mutate(m.enterpriseId)}
                >
                  <Check className={cn('mr-2 size-4', currentEnterpriseId === m.enterpriseId ? 'opacity-100' : 'opacity-0')} />
                  <div className="flex flex-col">
                    <span className="text-sm">{m.enterpriseName}</span>
                    <span className="text-xs text-muted-foreground">{m.roleDisplayName ?? m.roleName}</span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
