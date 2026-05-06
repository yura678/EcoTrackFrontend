import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  registerEnterpriseSchema,
  type RegisterEnterpriseValues,
} from '@application/auth/schemas/login.zod'
import { useSectorsQuery } from '@features/sectors/hooks/useSectorsQuery'
import { Id } from '@domain/shared/id'
import { useRegisterEnterpriseMutation } from '../hooks/useRegisterEnterpriseMutation'
import { mapServerErrorsToForm } from '@/shared/forms/server-errors'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/shared/ui/form'
import { Input } from '@/shared/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select'

// Backend property names → form field paths. Lowercase-first-letter handles SectorId,
// EnterpriseName, Edrpou, Address, Email, Password automatically; only the ones that
// diverge from that pattern need an explicit entry here.
const SERVER_FIELD_MAP = {
  Name: 'firstName',
  FamilyName: 'lastName',
  RepeatPassword: 'confirmPassword',
  UserName: 'email',
} as const

export default function RegisterEnterprisePage() {
  const navigate = useNavigate()
  const mutation = useRegisterEnterpriseMutation()
  const sectorsQuery = useSectorsQuery()
  const form = useForm<RegisterEnterpriseValues>({
    resolver: zodResolver(registerEnterpriseSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      firstName: '',
      lastName: '',
      enterpriseName: '',
      edrpou: '',
      address: '',
      sectorId: '',
    },
  })
  const handle = form.handleSubmit(async (v) => {
    try {
      await mutation.mutateAsync({
        email: v.email,
        password: v.password,
        firstName: v.firstName,
        lastName: v.lastName,
        enterpriseName: v.enterpriseName,
        edrpou: v.edrpou,
        address: v.address,
        sectorId: Id<'Sector'>(v.sectorId),
      })
      toast.success('Account created. Check your email to confirm.')
      navigate('/login')
    } catch (e) {
      mapServerErrorsToForm(e, form, SERVER_FIELD_MAP)
    }
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Register your enterprise</CardTitle>
        <CardDescription>Create the first administrator account for your organization.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={handle} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First name</FormLabel>
                    <FormControl>
                      <Input {...field} />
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
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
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
            <FormField
              control={form.control}
              name="enterpriseName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Enterprise name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="edrpou"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>EDRPOU</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Enterprise address</FormLabel>
                  <FormControl>
                    <Input {...field} maxLength={500} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sectorId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sector</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={sectorsQuery.isLoading || sectorsQuery.isError}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            sectorsQuery.isLoading ? 'Loading sectors…' : 'Choose a sector'
                          }
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(sectorsQuery.data ?? []).map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.code} — {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {sectorsQuery.isError ? (
                    <p className="text-sm text-destructive">
                      Couldn't load sectors.{' '}
                      <button
                        type="button"
                        onClick={() => sectorsQuery.refetch()}
                        className="underline"
                      >
                        Retry
                      </button>
                    </p>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              className="w-full"
              disabled={mutation.isPending || sectorsQuery.isLoading}
            >
              {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              Create account
            </Button>
            <p className="text-sm text-center text-muted-foreground">
              Already have an account?{' '}
              <Link to="/login" className="text-primary hover:underline">
                Sign in
              </Link>
            </p>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}
