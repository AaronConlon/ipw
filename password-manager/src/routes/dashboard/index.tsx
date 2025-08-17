import { createFileRoute } from '@tanstack/react-router'
import React, { Suspense } from 'react'
import { Spin } from 'antd'

// 懒加载新的 Dashboard 页面
const DashboardPageLazy = React.lazy(() => import('../../pages/DashboardPage'))

const DashboardLoader = () => (
  <div className="flex items-center justify-center p-8">
    <Spin size="large" tip="正在加载密码数据..." />
  </div>
)

function DashboardComponent() {
  const parentLoaderData = Route.useRouteContext({
    from: '/dashboard'
  })

  return (
    <Suspense fallback={<DashboardLoader />}>
      <DashboardPageLazy 
        shouldShowSetLockPasswordModal={parentLoaderData?.shouldShowSetLockPasswordModal}
      />
    </Suspense>
  )
}

export const Route = createFileRoute('/dashboard/')({
  component: DashboardComponent,
})