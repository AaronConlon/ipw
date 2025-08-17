import { createFileRoute, redirect } from '@tanstack/react-router'
import React, { Suspense } from 'react'
import { Spin } from 'antd'
import { AuthService } from '../utils/auth'
import { useAuthStore } from '../hooks/useAuth'

// 懒加载解锁页面组件
const UnlockPageLazy = React.lazy(() => import('../pages/UnlockPage'))

const UnlockLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-gray-50">
    <Spin size="large" tip="正在加载解锁页面..." />
  </div>
)

export const Route = createFileRoute('/unlock')({
  beforeLoad: async () => {
    const authState = useAuthStore.getState()
    
    // 如果没有登录令牌，重定向到登录页
    if (!AuthService.isAuthenticated()) {
      throw redirect({
        to: '/login',
      })
    }
    
    // 如果已经有加密密钥且未锁定，重定向到仪表板
    if (AuthService.hasCryptoKeys() && !authState.isLocked) {
      throw redirect({
        to: '/dashboard',
      })
    }
  },
  component: () => (
    <Suspense fallback={<UnlockLoader />}>
      <UnlockPageLazy />
    </Suspense>
  ),
})