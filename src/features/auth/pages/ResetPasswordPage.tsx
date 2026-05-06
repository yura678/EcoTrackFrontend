import { useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  resetPasswordSchema,
  type ResetPasswordValues,
} from '@application/auth/schemas/login.zod'
import { useResetPasswordMutation } from '../hooks/useResetPasswordMutation'
import { mapServerErrorsToForm } from '@/shared/forms/server-errors'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/shared/ui/form'
import { Input } from '@/shared/ui/input'
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const email = params.get('email') ?? ''
  const token = params.get('token') ?? ''
  const mutation = useResetPasswordMutation()

  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { email, token, newPassword: '', confirmPassword: '' },
  })

  useEffect(() => {
    form.reset({ email, token, newPassword: '', confirmPassword: '' })
  }, [email, token, form])

  if (!email || !token) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Invalid reset link</CardTitle>
          <CardDescription>
            This password reset link is missing required parameters. Request a new one.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Alert variant="destructive">
            <AlertTitle>Link is incomplete</AlertTitle>
            <AlertDescription>
              The email or token is missing from the URL. Reset links expire after a while — request
              a fresh one and try again.
            </AlertDescription>
          </Alert>
          <div className="flex gap-2">
            <Button asChild variant="outline" className="flex-1">
              <Link to="/login">Back to login</Link>
            </Button>
            <Button asChild className="flex-1">
              <Link to="/forgot-password">Request new link</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const handle = form.handleSubmit(async (v) => {
    try {
      await mutation.mutateAsync({
        email: v.email,
        token: v.token,
        newPassword: v.newPassword,
      })
      toast.success('Password updated. Sign in with your new password.')
      navigate('/login', { state: { email: v.email } })
    } catch (e) {
      mapServerErrorsToForm(e, form)
    }
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Set a new password</CardTitle>
        <CardDescription>
          Choose a new password for <span className="font-medium">{email}</span>.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={handle} className="space-y-3">
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New password</FormLabel>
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
                  <FormLabel>Confirm new password</FormLabel>
                  <FormControl>
                    <Input type="password" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
              Update password
            </Button>
            <p className="text-sm text-center text-muted-foreground">
              <Link to="/login" className="text-primary hover:underline">
                Back to login
              </Link>
            </p>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}
