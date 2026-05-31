import { LogOut, Menu, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
// Topbar is app-level chrome (auth menu, enterprise switcher) that doesn't fit the "generic
// primitive" contract of shared/. Relocating to app/router/layouts/ would be cleaner — until
// then, suppress the architectural lint rule here.
/* eslint-disable no-restricted-imports */
import { useUseCase, container } from '@app/di/container'
import { logoutCommand } from '@application/auth/commands/logout.command'
import { useCurrentUser, useSessionStore } from '@stores/session.store'
import { useUiStore } from '@stores/ui.store'
import { EnterpriseSwitcher } from '@features/auth/components/EnterpriseSwitcher'
/* eslint-enable no-restricted-imports */
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/shared/ui/avatar'
import { ThemeToggle } from '@/shared/theme/ThemeToggle'

const initials = (email: string) => email.split('@')[0].slice(0, 2).toUpperCase()

export const Topbar = () => {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const toggleSidebar = useUiStore((s) => s.toggleSidebar)
  const user = useCurrentUser()
  const roles = useSessionStore((s) => s.roles)
  const logout = useUseCase((c) => logoutCommand(c.authRepository))

  const logoutMutation = useMutation({
    mutationFn: async () => logout(),
    onSettled: () => {
      // tokenStorage.clear() resets the session store AND drops the session hint (the refresh
      // cookie itself is cleared server-side by /auth/logout). Then drop every React Query
      // cache so the next login starts clean.
      container.tokenStorage.clear()
      qc.clear()
      navigate('/login', { replace: true })
    },
  })

  return (
    <header className="h-14 border-b bg-background flex items-center px-4 gap-3">
      <Button variant="ghost" size="icon" onClick={toggleSidebar} aria-label="Toggle sidebar">
        <Menu className="size-4" />
      </Button>
      <EnterpriseSwitcher />
      <div className="flex-1" />
      <ThemeToggle />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Account menu">
            <Avatar className="size-8">
              <AvatarFallback>{user ? initials(user.email) : '?'}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col">
              <span className="text-sm font-medium">{user?.email}</span>
              <span className="text-xs text-muted-foreground">{roles.join(', ')}</span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => navigate('/profile')}>
            <User className="mr-2 size-4" /> Profile
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => logoutMutation.mutate()}>
            <LogOut className="mr-2 size-4" /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
