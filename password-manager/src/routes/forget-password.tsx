import { createFileRoute, redirect } from '@tanstack/react-router'
import React, { Suspense } from 'react'
import { Spin } from 'antd'
import { AuthService } from '../utils/auth'

// 懒加载忘记密码页面组件
const ForgetPasswordPageLazy = React.lazy(() => import('../pages/ForgetPasswordPage'))

const ForgetPasswordLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-gray-50">
    <Spin size="large" tip="正在加载重置密码页面..." />
  </div>
)

export const Route = createFileRoute('/forget-password')({
  beforeLoad: async () => {
    // 如果已经登录，重定向到仪表板
    if (AuthService.isAuthenticated()) {
      throw redirect({
        to: '/dashboard',
      })
    }
  },
  component: () => (
    <Suspense fallback={<ForgetPasswordLoader />}>
      <ForgetPasswordPageLazy />
    </Suspense>
  ),
})