import { TRPCError } from '@trpc/server'
import bcrypt from 'bcryptjs'
import { authenticator } from 'otplib'
import { router, protectedProcedure } from '../trpc'
import { SetupTOTPSchema, EnableTOTPSchema, DisableTOTPSchema, VerifyTOTPSchema } from '../schema'


export const totpRouter = router({
  // 设置 TOTP - 生成密钥和二维码
  setup: protectedProcedure
    .input(SetupTOTPSchema)
    .mutation(async ({ input, ctx }) => {
      const { password } = input
      const user = ctx.user
      
      // 验证用户当前密码
      const userWithPassword = await ctx.db.getUserByEmailWithPassword(user.email)
      if (!userWithPassword) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: '用户不存在'
        })
      }
      
      const isValidPassword = await bcrypt.compare(password, userWithPassword.password_hash)
      if (!isValidPassword) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: '密码错误'
        })
      }
      
      // 生成 TOTP 密钥
      const secret = authenticator.generateSecret()
      
      // 生成服务名称和标签
      const serviceName = 'IPW 密码管理器'
      const accountName = user.email
      const issuer = 'IPW'
      
      // 生成 otpauth URL
      const otpauthUrl = authenticator.keyuri(accountName, serviceName, secret)
      
      // 使用外部二维码服务生成二维码URL
      const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(otpauthUrl)}`
      
      // 保存密钥到数据库（但不启用）
      await ctx.db.setupTOTP(user.email, secret)
      
      return {
        secret,
        qrCodeUrl,
        otpauthUrl,
        manualEntryKey: secret,
        serviceName,
        accountName
      }
    }),

  // 启用 TOTP - 验证用户输入的代码
  enable: protectedProcedure
    .input(EnableTOTPSchema)
    .mutation(async ({ input, ctx }) => {
      const { totpCode } = input
      const user = ctx.user
      
      // 获取用户的 TOTP 密钥
      const secret = await ctx.db.getTOTPSecret(user.email)
      if (!secret) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: '请先设置 TOTP'
        })
      }
      
      // 验证 TOTP 代码
      const isValid = authenticator.verify({
        token: totpCode,
        secret: secret
      })
      
      if (!isValid) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'TOTP 代码无效'
        })
      }
      
      // 启用 TOTP
      await ctx.db.enableTOTP(user.email, [])
      
      return {
        success: true,
        message: 'TOTP 已成功启用'
      }
    }),

  // 禁用 TOTP
  disable: protectedProcedure
    .input(DisableTOTPSchema)
    .mutation(async ({ input, ctx }) => {
      const { password } = input
      const user = ctx.user
      
      // 验证用户当前密码
      const userWithPassword = await ctx.db.getUserByEmailWithPassword(user.email)
      if (!userWithPassword) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: '用户不存在'
        })
      }
      
      const isValidPassword = await bcrypt.compare(password, userWithPassword.password_hash)
      if (!isValidPassword) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: '密码错误'
        })
      }
      
      // 检查是否启用了 TOTP
      const isTotpEnabled = await ctx.db.isTOTPEnabled(user.email)
      if (!isTotpEnabled) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'TOTP 未启用'
        })
      }
      
      // 禁用 TOTP 只需要密码验证，不需要 TOTP 代码
      
      // 禁用 TOTP
      await ctx.db.disableTOTP(user.email)
      
      return {
        success: true,
        message: 'TOTP 已成功禁用'
      }
    }),

  // 验证 TOTP 代码
  verify: protectedProcedure
    .input(VerifyTOTPSchema)
    .mutation(async ({ input, ctx }) => {
      const { totpCode } = input
      const user = ctx.user
      
      // 检查是否启用了 TOTP
      const isTotpEnabled = await ctx.db.isTOTPEnabled(user.email)
      if (!isTotpEnabled) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'TOTP 未启用'
        })
      }
      
      const secret = await ctx.db.getTOTPSecret(user.email)
      if (!secret) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'TOTP 配置错误'
        })
      }
      
      // 验证 TOTP 代码
      const isValidTotp = authenticator.verify({
        token: totpCode,
        secret: secret
      })
      
      if (isValidTotp) {
        return {
          success: true,
          message: 'TOTP 验证成功'
        }
      }
      
      // 如果 TOTP 无效，尝试备用码
      const isValidBackup = await ctx.db.verifyBackupCode(user.email, totpCode)
      if (isValidBackup) {
        return {
          success: true,
          message: '备用码验证成功',
          usedBackupCode: true
        }
      }
      
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'TOTP 代码或备用码无效'
      })
    }),

  // 获取 TOTP 状态
  status: protectedProcedure
    .query(async ({ ctx }) => {
      const user = ctx.user
      const isTotpEnabled = await ctx.db.isTOTPEnabled(user.email)
      
      return {
        enabled: isTotpEnabled
      }
    })
})