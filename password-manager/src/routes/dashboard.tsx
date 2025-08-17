import { createFileRoute, redirect, Outlet } from '@tanstack/react-router';
import React, { Suspense } from 'react';
import { Spin } from 'antd';
import { AuthService } from '../utils/auth';
import { CryptoService } from '../utils/crypto';
import { useAuthStore } from '../hooks/useAuth';
import { z } from 'zod';

// 懒加载主布局组件
const MainLayoutLazy = React.lazy(() => import('../layouts/MainLayout'));

const DashboardLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <Spin size="large" tip="正在加载仪表板..." />
  </div>
);

const dashboardSearchSchema = z.object({
  group: z.string().optional().default(''),
  search: z.string().optional().default(''),
  page: z.number().optional().default(1),
  pageSize: z.number().optional().default(20),
});

export const Route = createFileRoute('/dashboard')({
  validateSearch: dashboardSearchSchema,
  beforeLoad: async () => {
    const authState = useAuthStore.getState();

    // 检查是否已登录
    if (!AuthService.isAuthenticated()) {
      throw redirect({
        to: '/login',
      });
    }

    // 检查是否已锁定
    if (authState.isLocked) {
      throw redirect({
        to: '/unlock',
      });
    }
  },
  loader: async () => {
    // 检查是否设置了锁定密码
    const user = AuthService.getUser();
    let hasLockPassword = false;

    if (user) {
      hasLockPassword = CryptoService.hasLockPasswordData(user.email);
    }

    // 返回状态信息给组件使用
    return {
      shouldShowSetLockPasswordModal: !hasLockPassword,
    };
  },
  component: () => (
    <Suspense fallback={<DashboardLoader />}>
      <Outlet />
    </Suspense>
  ),
});
