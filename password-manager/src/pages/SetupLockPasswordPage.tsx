import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Card, Typography } from 'antd';
import { KeyOutlined, SafetyOutlined } from '@ant-design/icons';
import { useNavigate } from '@tanstack/react-router';
import { useAuth } from '../hooks/useAuth';
import { toast } from 'sonner';

const { Title, Text } = Typography;

interface LockPasswordForm {
  lockPassword: string;
  confirmLockPassword: string;
}

export default function SetupLockPasswordPage() {
  const { user, isAuthenticated, hasLockPassword, setLockPassword } = useAuth();
  const navigate = useNavigate();
  const [form] = Form.useForm<LockPasswordForm>();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // 如果未登录，重定向到登录页
    if (!isAuthenticated || !user) {
      navigate({ to: '/login' });
      return;
    }

    // 如果已有锁定密码，重定向到 dashboard
    if (hasLockPassword()) {
      navigate({ to: '/dashboard' });
      return;
    }
  }, [isAuthenticated, user, navigate, hasLockPassword]);

  const handleSubmit = async (values: LockPasswordForm) => {
    if (!user) return;

    if (values.lockPassword !== values.confirmLockPassword) {
      toast.error('两次输入的锁定密码不一致');
      return;
    }

    setLoading(true);
    try {
      // 直接保存锁定密码到localStorage
      setLockPassword(values.lockPassword);

      toast.success('锁定密码设置成功');
      navigate({ to: '/dashboard' });
    } catch (error) {
      toast.error('设置锁定密码失败');
      console.error('Setup lock password failed:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50">
      <Card className="w-96">
        <div className="mb-6 text-center">
          <SafetyOutlined className="text-4xl text-blue-600 mb-4" />
          <Title level={3} className="mb-2">设置锁定密码</Title>
          <Text type="secondary" className="block mb-2">
            欢迎使用 IPW 密码管理器，{user.email}
          </Text>
          <Text type="secondary" className="text-sm">
            为了您的便利和安全，请设置一个简单的锁定密码。
          </Text>
        </div>

        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
          <Text className="text-blue-600 text-sm">
            💡 锁定密码用于快速解锁应用，与您的主密码不同，可以设置得简单一些。
          </Text>
        </div>

        <Form
          form={form}
          name="setupLockPassword"
          onFinish={handleSubmit}
          autoComplete="off"
          layout="vertical"
        >
          <Form.Item
            name="lockPassword"
            label="锁定密码"
            rules={[
              { required: true, message: '请输入锁定密码!' },
              { min: 4, message: '锁定密码至少4位!' },
            ]}
          >
            <Input.Password
              prefix={<KeyOutlined />}
              placeholder="输入锁定密码"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="confirmLockPassword"
            label="确认锁定密码"
            rules={[
              { required: true, message: '请确认锁定密码!' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('lockPassword') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('两次输入的锁定密码不一致!'));
                },
              }),
            ]}
          >
            <Input.Password
              prefix={<KeyOutlined />}
              placeholder="再次输入锁定密码"
              size="large"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              size="large"
              block
            >
              完成设置
            </Button>
          </Form.Item>
        </Form>

        <div className="text-center mt-6">
          <Text type="secondary" className="text-xs">
            锁定密码将在本地加密存储，与您的邮箱强绑定
          </Text>
        </div>
      </Card>
    </div>
  );
}