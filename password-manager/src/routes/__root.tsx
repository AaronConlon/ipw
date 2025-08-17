import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/router-devtools'
import React, { Suspense } from 'react'
import { Spin } from 'antd'
import NotFoundPage from '../pages/NotFoundPage'

// 全局加载组件
const GlobalLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <Spin size="large" tip="加载中..." />
  </div>
)

function RootComponent() {
  return (
    <Suspense fallback={<GlobalLoader />}>
      <Outlet />
      {process.env.NODE_ENV === 'development' && <TanStackRouterDevtools />}
    </Suspense>
  )
}

export const Route = createRootRoute({
  component: RootComponent,
  notFoundComponent: NotFoundPage,
})