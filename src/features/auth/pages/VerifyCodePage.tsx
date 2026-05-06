import { useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { verifyCodeSchema, type VerifyCodeValues } from '@application/auth/schemas/login.zod'
import { useVerifyCodeMutation } from '../hooks/useVerifyCodeMutation'
import { mapServerErrorsToForm } from '@/shared/forms/server-errors'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/shared/ui/form'
import { Input } from '@/shared/ui/input'

interface LocationState {
  readonly email?: string
}

export default function VerifyCodePage() {
  const location = useLocation()
  const initialEmail = (location.state as LocationState | null)?.email ?? ''
  const mutation = useVerifyCodeMutation('/dashboard')
  const form = useForm<VerifyCodeValues>({
    resolver: zodResolver(verifyCodeSchema),
    defaultValues: { email: initialEmail, code: '' },
  })
  const handle = form.handleSubmit(async (v) => {
    try {
      await mutation.mutateAsync(v)
    } catch (e) {
      mapServerErrorsToForm(e, form)
    }
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Enter verification code</CardTitle>
        <CardDescription>Enter the 6-digit code we sent to your email.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={handle} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" autoComplete="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Code</FormLabel>
                  <FormControl>
                    <Input inputMode="numeric" maxLength={6} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              Verify
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}
