import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth';
import SetLockPasswordModal from '../components/SetLockPasswordModal';

interface MainLayoutProps {
  children: React.ReactNode;
  shouldShowSetLockPasswordModal?: boolean;
}

export default function MainLayout({
  children,
  shouldShowSetLockPasswordModal = false,
}: MainLayoutProps) {
  const navigate = useNavigate();
  const { user, logout, lock } = useAuth();
  const [showSetLockPasswordModal, setShowSetLockPasswordModal] = useState(
    shouldShowSetLockPasswordModal
  );
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  // 监听shouldShowSetLockPasswordModal的变化
  useEffect(() => {
    setShowSetLockPasswordModal(shouldShowSetLockPasswordModal);
  }, [shouldShowSetLockPasswordModal]);

  const handleLogout = () => {
    logout();
    toast.success('退出成功');
    navigate({ to: '/login' });
  };

  const handleLock = () => {
    if (!user) return;
    
    // 检查是否设置了锁定密码
    const lockPassword = localStorage.getItem(`lock-password-${user.email}`);
    if (!lockPassword) {
      toast.info('请先设置锁定密码');
      // 2秒后跳转到设置页面
      setTimeout(() => {
        navigate({ to: '/settings', search: { section: 'security' } });
      }, 2000);
      return;
    }
    
    lock();
    navigate({ to: '/unlock' });
  };


  const handleLockPasswordConfirm = (password: string) => {
    // 这里可以添加保存解锁密码的逻辑
    // 可以调用 CryptoService 来保存密码
    toast.success('解锁密码设置成功');
    setShowSetLockPasswordModal(false);

    // 可选：刷新页面以更新状态
    // window.location.reload()
  };

  if (!user) {
    return null;
  }

  return (
    <>
      {/* Header */}
      <header className="sticky top-0 bg-white border-b border-gray-200 z-40">
        <div className="flex items-center justify-between px-6 py-4 mx-auto max-w-[1400px]">
          {/* Logo and Brand */}
          <div className="flex items-center space-x-3">
            <img 
              src="/src/assets/logo.svg" 
              alt="IPW Logo" 
              className="w-8 h-8"
            />
            <span className="text-lg font-semibold text-gray-900">IPW</span>
          </div>

          {/* User Actions */}
          <div className="flex items-center space-x-3">
            {/* Settings Icon */}
            <Link
              to="/settings"
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </Link>

            {/* Notification */}
            <button className="relative p-2 text-gray-400 hover:text-gray-600">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 17h5l-5 5v-5z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 7h6a2 2 0 012 2v10l-5-5-5 5V9a2 2 0 012-2z"
                />
              </svg>
              <span className="absolute top-1 right-1 w-2 h-2 bg-green-500 rounded-full"></span>
            </button>

            {/* User Avatar */}
            <div className="relative">
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="flex items-center space-x-2 p-1 rounded-lg hover:bg-gray-100"
              >
                <img
                  src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=32&h=32&fit=crop&crop=face"
                  alt="User"
                  className="w-8 h-8 rounded-full"
                />
              </button>

              {/* User Dropdown */}
              {showUserDropdown && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                  <div className="py-1">
                    <Link
                      to="/settings"
                      search={{ section: 'security' }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 block"
                      onClick={() => setShowUserDropdown(false)}
                    >
                      账户安全
                    </Link>
                    <hr className="my-1" />
                    <button
                      onClick={handleLock}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      锁定
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      退出登录
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content with calculated height */}
      <div style={{ height: 'calc(100vh - 80px)' }} className="bg-white">
        {children}
      </div>

      {/* 设置解锁密码模态框 */}
      <SetLockPasswordModal
        open={showSetLockPasswordModal}
        onCancel={() => setShowSetLockPasswordModal(false)}
        onConfirm={handleLockPasswordConfirm}
      />
    </>
  );
}
