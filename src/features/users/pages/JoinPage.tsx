import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useUseCase, container } from '@app/di/container'
import { logoutCommand } from '@application/auth/commands/logout.command'
import { joinSchema, type JoinValues } from '@application/auth/schemas/login.zod'
import type { InvitationPreview } from '@domain/admin'
import { useCurrentUser, useIsAuthenticated } from '@stores/session.store'
import { mapServerErrorsToForm } from '@/shared/forms/server-errors'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/shared/ui/form'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import { useInvitationPreview } from '../hooks/useInvitationPreview'
import { useRegisterByInvitation } from '../hooks/useRegisterByInvitation'
import { useAcceptInvitation } from '../hooks/useAcceptInvitation'

const eq = (a: string | null | undefined, b: string | null | undefined) =>
  a !== null && a !== undefined && b !== null && b !== undefined &&
  a.trim().toLowerCase() === b.trim().toLowerCase()

export default function JoinPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const preview = useInvitationPreview(token)
  const isAuthed = useIsAuthenticated()
  const user = useCurrentUser()

  if (!token) {
    return <InvalidLinkCard />
  }
  if (preview.isLoading) {
    return <LoadingCard />
  }
  if (preview.isError || !preview.data) {
    return <ExpiredCard />
  }

  const info = preview.data
  if (!isAuthed) {
    return <RegisterOrSignInPanel info={info} token={token} />
  }
  if (eq(user?.email, info.email)) {
    return <AcceptPanel info={info} token={token} />
  }
  return <EmailMismatchPanel info={info} sessionEmail={user?.email ?? ''} token={token} />
}

const InvalidLinkCard = () => (
  <Card>
    <CardHeader>
      <CardTitle>Invalid invitation link</CardTitle>
    </CardHeader>
    <CardContent className="space-y-3">
      <Alert variant="destructive">
        <AlertTitle>Token is missing</AlertTitle>
        <AlertDescription>
          This invitation link is missing the required token. Ask your admin to send a new
          invitation.
        </AlertDescription>
      </Alert>
      <Button asChild variant="outline" className="w-full">
        <Link to="/login">Back to login</Link>
      </Button>
    </CardContent>
  </Card>
)

const LoadingCard = () => (
  <Card>
    <CardHeader>
      <CardTitle>Loading invitation…</CardTitle>
    </CardHeader>
    <CardContent className="space-y-3">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-10 w-full" />
    </CardContent>
  </Card>
)

const ExpiredCard = () => (
  <Card>
    <CardHeader>
      <CardTitle>Invitation unavailable</CardTitle>
    </CardHeader>
    <CardContent className="space-y-3">
      <Alert variant="destructive">
        <AlertTitle>Invalid, used, or expired</AlertTitle>
        <AlertDescription>
          This invitation link is no longer valid. Ask your admin to send you a new one.
        </AlertDescription>
      </Alert>
      <Button asChild variant="outline" className="w-full">
        <Link to="/login">Back to login</Link>
      </Button>
    </CardContent>
  </Card>
)

interface PanelProps {
  readonly info: InvitationPreview
  readonly token: string
}

const InvitationSummary = ({ info }: { readonly info: InvitationPreview }) => {
  const roleLabel = info.roleDisplayName ?? info.roleName
  return (
    <div className="rounded-md border bg-muted/30 p-3 space-y-2">
      <div>
        <div className="text-muted-foreground text-xs">Enterprise</div>
        <div className="font-medium">{info.enterpriseName}</div>
      </div>
      <div>
        <div className="text-muted-foreground text-xs">Role</div>
        <div className="font-medium">{roleLabel}</div>
      </div>
      <div>
        <div className="text-muted-foreground text-xs">Account email</div>
        <div className="font-medium">{info.email}</div>
      </div>
    </div>
  )
}

const AcceptPanel = ({ info, token }: PanelProps) => {
  const navigate = useNavigate()
  const accept = useAcceptInvitation()
  const onAccept = async () => {
    try {
      await accept.mutateAsync(token)
      navigate('/dashboard')
    } catch {
      // toast surfaced by mutation hook
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Accept invitation</CardTitle>
        <CardDescription>
          Join <span className="font-medium">{info.enterpriseName}</span> with your existing
          account.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <InvitationSummary info={info} />
        <Button onClick={onAccept} disabled={accept.isPending} className="w-full">
          {accept.isPending ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
          Accept invitation
        </Button>
        <p className="text-xs text-center text-muted-foreground">
          Expires {format(info.expiresAt, 'PPp')}
        </p>
      </CardContent>
    </Card>
  )
}

const EmailMismatchPanel = ({
  info,
  sessionEmail,
  token,
}: PanelProps & { readonly sessionEmail: string }) => {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const logout = useUseCase((c) => logoutCommand(c.authRepository))
  const returnTo = `/join?token=${encodeURIComponent(token)}`

  const logoutMutation = useMutation({
    mutationFn: async () => logout(),
    onSettled: () => {
      container.tokenStorage.clear()
      qc.clear()
      // After sign-out, drop the user back into login with the invitation URL preserved
      // so they can complete the accept loop once they sign in with the correct email.
      navigate('/login', { replace: true, state: { from: returnTo, email: info.email } })
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Wrong account</CardTitle>
        <CardDescription>This invitation belongs to a different email.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Alert variant="destructive">
          <AlertTitle>Signed in as the wrong user</AlertTitle>
          <AlertDescription>
            The invitation is for <span className="font-medium">{info.email}</span>. You're
            currently signed in as <span className="font-medium">{sessionEmail}</span>. Sign out
            and back in with the correct account to accept.
          </AlertDescription>
        </Alert>
        <Button
          onClick={() => logoutMutation.mutate()}
          disabled={logoutMutation.isPending}
          className="w-full"
        >
          {logoutMutation.isPending ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
          Sign out and continue
        </Button>
      </CardContent>
    </Card>
  )
}

const RegisterOrSignInPanel = ({ info, token }: PanelProps) => {
  const navigate = useNavigate()
  const mutation = useRegisterByInvitation()
  const roleLabel = info.roleDisplayName ?? info.roleName
  const returnTo = `/join?token=${encodeURIComponent(token)}`

  const form = useForm<JoinValues>({
    resolver: zodResolver(joinSchema),
    defaultValues: { firstName: '', lastName: '', password: '', confirmPassword: '' },
  })

  const handle = form.handleSubmit(async (v) => {
    try {
      await mutation.mutateAsync({
        token,
        email: info.email,
        firstName: v.firstName,
        lastName: v.lastName,
        password: v.password,
      })
      toast.success('Welcome! Sign in to continue.')
      navigate('/login', { state: { email: info.email } })
    } catch (e) {
      mapServerErrorsToForm(e, form)
    }
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Accept invitation</CardTitle>
        <CardDescription>
          You're invited to <span className="font-medium">{info.enterpriseName}</span> as{' '}
          <span className="font-medium">{roleLabel}</span>. Complete your profile to finish signing
          up.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="text-sm rounded-md border bg-muted/40 p-3 flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Already have an account?</span>
          <Button
            type="button"
            variant="link"
            className="h-auto p-0"
            onClick={() => navigate('/login', { state: { from: returnTo, email: info.email } })}
          >
            Sign in to accept
          </Button>
        </div>
        <Form {...form}>
          <form onSubmit={handle} className="space-y-3">
            <div className="text-sm rounded-md border bg-muted/30 p-3">
              <div className="text-muted-foreground text-xs">Account email</div>
              <div className="font-medium">{info.email}</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First name</FormLabel>
                    <FormControl>
                      <Input autoComplete="given-name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last name</FormLabel>
                    <FormControl>
                      <Input autoComplete="family-name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" autoComplete="new-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm password</FormLabel>
                    <FormControl>
                      <Input type="password" autoComplete="new-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
              Accept &amp; create account
            </Button>
            <p className="text-xs text-center text-muted-foreground">
              Expires {format(info.expiresAt, 'PPp')}
            </p>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}
