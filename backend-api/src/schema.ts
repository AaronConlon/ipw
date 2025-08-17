import { z } from 'zod'

// User schemas - 移除 admin role
export const CreateUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
})

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string()
})

export const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  created_at: z.string(),
  updated_at: z.string(),
  password_changed_at: z.string().nullable().optional(),
  reset_email_sent_at: z.string().nullable().optional(),
  totp_secret: z.string().nullable().optional(),
  totp_enabled: z.number().nullable().optional(),
  totp_backup_codes: z.string().nullable().optional()
})

// Password entry schemas
// 加密数据结构
export const EncryptedDataSchema = z.object({
  encryptedString: z.string(),
  iv: z.string(),
  mac: z.string()
})

// 客户端发送的加密密码条目
export const CreatePasswordEntrySchema = z.object({
  group_name: z.string().default('Default'),
  title: EncryptedDataSchema,
  url: EncryptedDataSchema.optional(),
  username: EncryptedDataSchema.optional(),
  password: EncryptedDataSchema,
  notes: EncryptedDataSchema.optional(),
  otpauth: EncryptedDataSchema.optional()
})

export const UpdatePasswordEntrySchema = z.object({
  id: z.string(),
  group_name: z.string().optional(),
  title: EncryptedDataSchema.optional(),
  url: EncryptedDataSchema.optional(),
  username: EncryptedDataSchema.optional(),
  password: EncryptedDataSchema.optional(),
  notes: EncryptedDataSchema.optional(),
  otpauth: EncryptedDataSchema.optional()
})

// 数据库中存储的加密密码条目
export const PasswordEntrySchema = z.object({
  id: z.string(),
  user_id: z.string(),
  group_name: z.string(),
  title: z.string(), // 存储为 JSON 字符串的加密数据
  url: z.string().nullable(), // 存储为 JSON 字符串的加密数据
  username: z.string().nullable(), // 存储为 JSON 字符串的加密数据
  password: z.string(), // 存储为 JSON 字符串的加密数据
  notes: z.string().nullable(), // 存储为 JSON 字符串的加密数据
  otpauth: z.string().nullable(), // 存储为 JSON 字符串的加密数据
  created_at: z.string(),
  updated_at: z.string()
})

// 分组相关 Schema
export const PasswordGroupSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  name: z.string(),
  created_at: z.string(),
  updated_at: z.string()
})

export const CreatePasswordGroupSchema = z.object({
  name: z.string().min(1, '分组名称不能为空')
})

export const UpdatePasswordGroupSchema = z.object({
  id: z.string(),
  name: z.string().min(1, '分组名称不能为空')
})

export const SearchPasswordsSchema = z.object({
  query: z.string().optional()
})

// OTP schemas
export const GenerateOTPSchema = z.object({
  email: z.string().email()
})

export const VerifyOTPSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6)
})

// Password reset schemas
export const SendResetEmailSchema = z.object({
  email: z.string().email()
})

export const ResetPasswordSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6),
  newPassword: z.string().min(6)
})

// TOTP schemas
export const SetupTOTPSchema = z.object({
  password: z.string() // 需要当前密码确认
})

export const EnableTOTPSchema = z.object({
  totpCode: z.string().length(6)
})

export const DisableTOTPSchema = z.object({
  password: z.string()
})

export const VerifyTOTPSchema = z.object({
  totpCode: z.string().length(6)
})

// Type exports
export type User = z.infer<typeof UserSchema>
export type CreateUser = z.infer<typeof CreateUserSchema>
export type LoginInput = z.infer<typeof LoginSchema>
export type PasswordEntry = z.infer<typeof PasswordEntrySchema>
export type CreatePasswordEntry = z.infer<typeof CreatePasswordEntrySchema>
export type UpdatePasswordEntry = z.infer<typeof UpdatePasswordEntrySchema>
export type SearchPasswords = z.infer<typeof SearchPasswordsSchema>
export type GenerateOTP = z.infer<typeof GenerateOTPSchema>
export type VerifyOTP = z.infer<typeof VerifyOTPSchema>
export type SendResetEmail = z.infer<typeof SendResetEmailSchema>
export type ResetPassword = z.infer<typeof ResetPasswordSchema>
export type SetupTOTP = z.infer<typeof SetupTOTPSchema>
export type EnableTOTP = z.infer<typeof EnableTOTPSchema>
export type DisableTOTP = z.infer<typeof DisableTOTPSchema>
export type VerifyTOTP = z.infer<typeof VerifyTOTPSchema>