import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { forgotPasswordSchema, type ForgotPasswordValues } from '@application/auth/schemas/login.zod'
import { useForgotPasswordMutation } from '../hooks/useForgotPasswordMutation'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/shared/ui/form'
import { Input } from '@/shared/ui/input'

const COOLDOWN_SECONDS = 30

export default function ForgotPasswordPage() {
  const mutation = useForgotPasswordMutation()
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  const handle = form.handleSubmit(async (v) => {
    try {
      await mutation.mutateAsync(v.email)
    } catch {
      // Anti-enumeration: backend returns 200 for both known and unknown emails. If we ever do
      // get an error here it's network-level — same neutral toast still applies.
    }
    toast.success('If an account with that email exists, a reset link has been sent.')
    setCooldown(COOLDOWN_SECONDS)
  })

  const disabled = mutation.isPending || cooldown > 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>Forgot password</CardTitle>
        <CardDescription>
          Enter your account email and we'll send a link to reset your password.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={handle} className="space-y-3">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" autoComplete="email" disabled={disabled} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={disabled}>
              {mutation.isPending ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
              {cooldown > 0 ? `Try again in ${cooldown}s` : 'Send reset link'}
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
