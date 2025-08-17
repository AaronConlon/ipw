import { createFileRoute, redirect } from '@tanstack/react-router';
import React, { Suspense } from 'react';
import { Spin } from 'antd';
import { AuthService } from '../utils/auth';
import { isMobileDevice } from '../utils/device';

// 懒加载登录页面组件
const LoginPageLazy = React.lazy(() => import('../pages/LoginPage'));

const LoginLoader = () => (
  <div className="flex justify-center items-center min-h-screen bg-gray-50">
    <Spin size="large" tip="正在加载登录页面..." />
  </div>
);

export const Route = createFileRoute('/login')({
  beforeLoad: async () => {
    // 如果已经登录且有加密密钥，重定向到仪表板
    if (AuthService.isFullyAuthenticated()) {
      throw redirect({
        to: '/dashboard',
      });
    }
  },
  loader() {
    const isMobile = isMobileDevice();
    return { isMobile };
  },
  component: () => {
    return (
      <Suspense fallback={<LoginLoader />}>
        <LoginPageLazy />
      </Suspense>
    );
  },
});
