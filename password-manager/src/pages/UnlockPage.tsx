import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Typography } from 'antd';
import { ArrowRightOutlined } from '@ant-design/icons';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth';
import { AuthService } from '../utils/auth';
import { CryptoService } from '../utils/crypto';

const { Text } = Typography;

interface UnlockForm {
  lockPassword: string;
}

export default function UnlockPage() {
  const [form] = Form.useForm<UnlockForm>();
  const [loading, setLoading] = useState(false);
  const [lockedUrl, setLockedUrl] = useState<string | null>(null);
  const navigate = useNavigate();
  const { user, unlock } = useAuth();

  useEffect(() => {
    // 获取锁定前的URL
    const savedUrl = sessionStorage.getItem('locked-url');
    setLockedUrl(savedUrl);
  }, []);

  const handleUnlock = async (values: UnlockForm) => {
    if (!user) {
      toast.error('用户信息不存在，请重新登录');
      AuthService.logout();
      navigate({ to: '/login' });
      return;
    }

    setLoading(true);
    try {
      // 使用新的unlock方法验证锁定密码
      const success = unlock(values.lockPassword);

      if (!success) {
        toast.error('锁定密码错误，请重试');
        return;
      }


      // 跳转到锁定前的页面或默认dashboard
      const targetUrl = lockedUrl || '/dashboard';
      sessionStorage.removeItem('locked-url'); // 清除已使用的URL

      navigate({ to: targetUrl });
    } catch (error) {
      console.error('Unlock error:', error);
      toast.error('锁定密码错误或解锁失败');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    AuthService.logout();
    navigate({ to: '/login' });
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* 主要内容区域 */}
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-sm">
          <Form
            form={form}
            name="unlock"
            onFinish={handleUnlock}
            autoComplete="off"
          >
            <div className="relative flex justify-center items-center gap-2">
              <Form.Item
                name="lockPassword"
                rules={[{ required: true, message: '' }]}
                noStyle
              >
                <Input
                  type="password"
                  placeholder="Enter your passcode"
                  autoFocus
                  className="!w-40"
                />
              </Form.Item>

              {/* 箭头按钮 */}
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                icon={<ArrowRightOutlined className="text-lg text-white" />}
              />
            </div>
          </Form>
        </div>
      </div>

      {/* 底部文字 */}
      <div className="pb-4 text-center px-6">
        <Text className="!text-gray-500 text-sm">
          If you don't remember your passcode, you can{' '}
          <button
            onClick={handleLogout}
            className="text-blue-500 underline bg-transparent border-0 cursor-pointer text-sm p-0 font-normal"
          >
            log out
          </button>
        </Text>
      </div>
    </div>
  );
}
