import { TRPCError } from '@trpc/server'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { router, publicProcedure, protectedProcedure } from '../trpc'
import { CreateUserSchema, LoginSchema, UserSchema } from '../schema'
import { signToken } from '../utils/jwt'

export const authRouter = router({
  register: publicProcedure
    .input(CreateUserSchema)
    .output(UserSchema.extend({ token: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const { email, password } = input
      
      // Normalize email
      const normalizedEmail = email.toLowerCase()
      
      // Check if user already exists
      const existingUser = await ctx.db.getUserByEmail(normalizedEmail)
      if (existingUser) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'User with this email already exists'
        })
      }
      
      // 前端传来的已经是密码哈希，再次哈希存储
      // 这样即使数据库泄露，也不能直接用于验证
      const passwordHash = await bcrypt.hash(password, 10)
      
      // Create user
      const user = await ctx.db.createUser(normalizedEmail, passwordHash)
      
      // Generate JWT token with normalized email
      const token = await signToken({
        userId: user.id,
        email: normalizedEmail,
        role: 'user'
      })
      
      return {
        ...user,
        token
      }
    }),

  login: publicProcedure
    .input(LoginSchema)
    .output(UserSchema.extend({ token: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const { email, password } = input
      
      try {
        // Normalize email
        const normalizedEmail = email.toLowerCase()
        console.log('Login attempt for email:', normalizedEmail)
        
        // Get user with password hash
        const user = await ctx.db.getUserByEmailWithPassword(normalizedEmail)
        console.log('User found:', user ? 'Yes' : 'No')
        if (user) {
          console.log('Database email:', user.email)
          console.log('Normalized email:', normalizedEmail)
        }
        
        if (!user) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'Invalid email or password'
          })
        }
      
      // 验证密码哈希
      // 前端传来的 password 参数已经是哈希后的值
      // 数据库中存储的是对这个哈希值再次哈希的结果
      const isValidPassword = await bcrypt.compare(password, user.password_hash)
      if (!isValidPassword) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid email or password'
        })
      }
      
      // Generate JWT token with normalized email
      const token = await signToken({
        userId: user.id,
        email: normalizedEmail,
        role: 'user'
      })
      
      return {
        id: user.id,
        email: user.email,
        created_at: user.created_at,
        updated_at: user.updated_at,
        password_changed_at: user.password_changed_at,
        reset_email_sent_at: user.reset_email_sent_at,
        totp_secret: user.totp_secret,
        totp_enabled: user.totp_enabled,
        totp_backup_codes: user.totp_backup_codes,
        token
      }
      } catch (error) {
        console.error('Login error:', error)
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Login failed: ' + (error instanceof Error ? error.message : 'Unknown error')
        })
      }
    }),

  me: protectedProcedure
    .output(UserSchema)
    .query(async ({ ctx }) => {
      console.log('me endpoint - JWT user info:', ctx.user)
      const user = await ctx.db.getUserByEmail(ctx.user.email)
      console.log('me endpoint - DB user found:', user ? 'Yes' : 'No')
      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'User not found'
        })
      }
      
      return user
    }),

  changePassword: protectedProcedure
    .input(z.object({
      currentPassword: z.string(),
      newPassword: z.string()
    }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const { currentPassword, newPassword } = input
      
      console.log('Change password request for email:', ctx.user.email)
      
      // Get user with password hash
      const user = await ctx.db.getUserByEmailWithPassword(ctx.user.email)
      console.log('Found user:', user ? 'Yes' : 'No')
      
      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: `User not found for email: ${ctx.user.email}`
        })
      }
      
      // Verify current password
      const isValidPassword = await bcrypt.compare(currentPassword, user.password_hash)
      if (!isValidPassword) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: '当前密码不正确'
        })
      }
      
      // Hash new password
      const newPasswordHash = await bcrypt.hash(newPassword, 10)
      
      // Update password in database
      await ctx.db.updatePasswordChangedAt(ctx.user.email, newPasswordHash)
      
      return { success: true }
    })
})