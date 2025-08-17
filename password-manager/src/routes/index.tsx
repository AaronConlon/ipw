import { createFileRoute, redirect } from '@tanstack/react-router'
import { AuthService } from '../utils/auth'

export const Route = createFileRoute('/')({
  beforeLoad: async () => {
    // 检查用户是否已登录
    if (AuthService.isAuthenticated()) {
      // 检查是否有加密密钥
      if (AuthService.hasCryptoKeys()) {
        throw redirect({
          to: '/dashboard',
        })
      } else {
        // 有登录令牌但没有加密密钥，需要重新输入主密码
        throw redirect({
          to: '/unlock',
        })
      }
    } else {
      // 未登录，跳转到登录页
      throw redirect({
        to: '/login',
      })
    }
  },
})