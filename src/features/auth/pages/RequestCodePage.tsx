import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { requestCodeSchema, type RequestCodeValues } from '@application/auth/schemas/login.zod'
import { useRequestCodeMutation } from '../hooks/useRequestCodeMutation'
import { mapServerErrorsToForm } from '@/shared/forms/server-errors'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/shared/ui/form'
import { Input } from '@/shared/ui/input'
import { toast } from 'sonner'

export default function RequestCodePage() {
  const navigate = useNavigate()
  const mutation = useRequestCodeMutation()
  const form = useForm<RequestCodeValues>({
    resolver: zodResolver(requestCodeSchema),
    defaultValues: { email: '' },
  })
  const handle = form.handleSubmit(async (v) => {
    try {
      await mutation.mutateAsync(v)
      toast.success('Verification code sent. Check your inbox.')
      navigate('/login/verify', { state: { email: v.email } })
    } catch (e) {
      mapServerErrorsToForm(e, form)
    }
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign in with code</CardTitle>
        <CardDescription>We'll send a one-time code to your email.</CardDescription>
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
            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              Send code
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}
