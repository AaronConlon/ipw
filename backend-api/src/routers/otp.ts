import { TRPCError } from '@trpc/server'
import { router, publicProcedure } from '../trpc'
import { GenerateOTPSchema, VerifyOTPSchema, SendResetEmailSchema, ResetPasswordSchema } from '../schema'
import bcrypt from 'bcryptjs'

// 生成6位随机数字OTP
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

// 模拟发送邮件（在实际项目中应该使用真实的邮件服务）
async function sendEmail(to: string, subject: string, content: string): Promise<void> {
  console.log(`[EMAIL] To: ${to}`)
  console.log(`[EMAIL] Subject: ${subject}`)
  console.log(`[EMAIL] Content: ${content}`)
  console.log('--- 模拟邮件发送完成 ---')
}

export const otpRouter = router({
  // 生成登录OTP
  generateLoginOTP: publicProcedure
    .input(GenerateOTPSchema)
    .mutation(async ({ input, ctx }) => {
      const { email } = input
      
      // 检查用户是否存在
      const user = await ctx.db.getUserByEmail(email)
      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: '用户不存在'
        })
      }
      
      // 清理过期的OTP
      await ctx.db.cleanupExpiredOTPs()
      
      // 生成新的OTP
      const otp = generateOTP()
      await ctx.db.createOTP(email, otp, 'login', 300) // 5分钟有效期
      
      // 发送邮件
      await sendEmail(
        email,
        'IPW 登录验证码',
        `您的登录验证码是: ${otp}\n\n验证码5分钟内有效，请勿泄露给他人。`
      )
      
      return {
        success: true,
        message: '验证码已发送到您的邮箱'
      }
    }),

  // 验证登录OTP
  verifyLoginOTP: publicProcedure
    .input(VerifyOTPSchema)
    .mutation(async ({ input, ctx }) => {
      const { email, otp } = input
      
      // 验证OTP
      const isValid = await ctx.db.verifyOTP(email, otp, 'login')
      if (!isValid) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: '验证码无效或已过期'
        })
      }
      
      // 获取用户信息并生成JWT token
      const user = await ctx.db.getUserByEmail(email)
      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: '用户不存在'
        })
      }
      
      // 生成JWT token（重用auth router中的逻辑）
      const { signToken } = await import('../utils/jwt')
      const token = await signToken({
        userId: user.id,
        email: user.email
      })
      
      return {
        ...user,
        token
      }
    }),

  // 发送重置密码邮件
  sendResetEmail: publicProcedure
    .input(SendResetEmailSchema)
    .mutation(async ({ input, ctx }) => {
      const { email } = input
      
      // 检查用户是否存在
      const user = await ctx.db.getUserByEmail(email)
      if (!user) {
        // 为了安全，即使用户不存在也返回成功
        return {
          success: true,
          message: '如果该邮箱已注册，您将收到重置密码的邮件'
        }
      }
      
      // 检查是否可以发送重置邮件（防重复请求）
      const canSend = await ctx.db.canSendResetEmail(email)
      if (!canSend) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: '请求过于频繁，请稍后再试'
        })
      }
      
      // 清理过期的OTP
      await ctx.db.cleanupExpiredOTPs()
      
      // 生成重置密码OTP
      const otp = generateOTP()
      await ctx.db.createOTP(email, otp, 'reset_password', 600) // 10分钟有效期
      
      // 更新重置邮件发送时间
      await ctx.db.updateResetEmailSentAt(email)
      
      // 发送邮件
      await sendEmail(
        email,
        'IPW 密码重置验证码',
        `您正在重置IPW密码。\n\n重置验证码是: ${otp}\n\n验证码10分钟内有效，如非本人操作请忽略此邮件。`
      )
      
      return {
        success: true,
        message: '重置密码的验证码已发送到您的邮箱'
      }
    }),

  // 重置密码
  resetPassword: publicProcedure
    .input(ResetPasswordSchema)
    .mutation(async ({ input, ctx }) => {
      const { email, otp, newPassword } = input
      
      // 验证重置密码OTP
      const isValid = await ctx.db.verifyOTP(email, otp, 'reset_password')
      if (!isValid) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: '验证码无效或已过期'
        })
      }
      
      // 检查用户是否存在
      const user = await ctx.db.getUserByEmail(email)
      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: '用户不存在'
        })
      }
      
      // 加密新密码
      const newPasswordHash = await bcrypt.hash(newPassword, 10)
      
      // 更新密码和密码更改时间
      await ctx.db.updatePasswordChangedAt(email, newPasswordHash)
      
      return {
        success: true,
        message: '密码重置成功，请使用新密码登录'
      }
    })
})