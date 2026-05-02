import { z } from 'zod'

export const passwordLoginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export type PasswordLoginValues = z.infer<typeof passwordLoginSchema>

export const requestCodeSchema = z.object({
  email: z.string().email('Invalid email'),
})

export type RequestCodeValues = z.infer<typeof requestCodeSchema>

export const verifyCodeSchema = z.object({
  email: z.string().email('Invalid email'),
  code: z.string().regex(/^\d{6}$/, 'Code must be 6 digits'),
})

export type VerifyCodeValues = z.infer<typeof verifyCodeSchema>

export const registerEnterpriseSchema = z
  .object({
    email: z.string().email('Invalid email'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
    firstName: z.string().min(1, 'Required'),
    lastName: z.string().min(1, 'Required'),
    enterpriseName: z.string().min(1, 'Required'),
    edrpou: z.string().regex(/^\d{8,10}$/, 'EDRPOU must be 8 to 10 digits'),
    address: z.string().min(1, 'Required').max(500, 'Address must not exceed 500 characters'),
    sectorId: z.string().uuid('Select a sector'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })

export type RegisterEnterpriseValues = z.infer<typeof registerEnterpriseSchema>

export const forgotPasswordSchema = z.object({ email: z.string().email() })
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>

export const resetPasswordSchema = z
  .object({
    email: z.string().email('Invalid email'),
    token: z.string().min(1),
    newPassword: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>

export const joinSchema = z
  .object({
    firstName: z.string().min(1, 'Required'),
    lastName: z.string().min(1, 'Required'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
export type JoinValues = z.infer<typeof joinSchema>
