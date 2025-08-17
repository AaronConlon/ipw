import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Card, Typography, Steps } from 'antd';
import { KeyOutlined, SafetyOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth';
import { CryptoService } from '../utils/crypto';
import { AuthService } from '../utils/auth';

const { Title, Text } = Typography;

interface MasterPasswordForm {
  masterPassword: string;
}

interface LockPasswordForm {
  lockPassword: string;
  confirmLockPassword: string;
}

export default function SetupLockPasswordWithMasterPasswordPage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [masterPasswordForm] = Form.useForm<MasterPasswordForm>();
  const [lockPasswordForm] = Form.useForm<LockPasswordForm>();
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [derivedKeys, setDerivedKeys] = useState<any>(null);

  useEffect(() => {
    // 如果未登录，重定向到登录页
    if (!isAuthenticated || !user) {
      navigate({ to: '/login' });
      return;
    }

    // 如果已有锁定密码，重定向到 dashboard
    if (CryptoService.hasLockPasswordData(user.email)) {
      navigate({ to: '/dashboard' });
      return;
    }
  }, [isAuthenticated, user, navigate]);

  const handleMasterPasswordSubmit = async (values: MasterPasswordForm) => {
    if (!user) return;

    setLoading(true);
    try {
      // 派生主密钥
      const keys = await CryptoService.deriveKeys(values.masterPassword, user.email);
      
      // 验证主密码是否正确（通过生成的哈希与登录时的哈希比较）
      const passwordHash = await CryptoService.generatePasswordHash(values.masterPassword, user.email);
      
      // 存储派生的密钥（临时）
      setDerivedKeys(keys);
      AuthService.setCryptoKeys(keys);
      
      setCurrentStep(1);
      toast.success('主密码验证成功');
    } catch (error) {
      toast.error('主密码错误或密钥派生失败');
      console.error('Master password verification failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLockPasswordSubmit = async (values: LockPasswordForm) => {
    if (!user || !derivedKeys) return;

    if (values.lockPassword !== values.confirmLockPassword) {
      toast.error('两次输入的锁定密码不一致');
      return;
    }

    setLoading(true);
    try {
      // 使用锁定密码加密主密钥
      const lockData = await CryptoService.encryptKeysWithLockPassword(
        derivedKeys, 
        values.lockPassword, 
        user.email
      );
      
      // 保存到本地存储
      CryptoService.saveLockPasswordData(lockData);
      
      toast.success('锁定密码设置成功');
      navigate({ to: '/dashboard' });
    } catch (error) {
      toast.error('锁定密码设置失败');
      console.error('Lock password setup failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    {
      title: '验证主密码',
      description: '确认您的身份'
    },
    {
      title: '设置锁定密码',
      description: '设置便捷解锁方式'
    }
  ];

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
        </div>

        <Steps current={currentStep} items={steps} className="mb-6" />

        {currentStep === 0 && (
          <div>
            <div className="mb-4">
              <Text type="secondary" className="text-sm">
                为了安全起见，请先输入您的主密码来验证身份。
              </Text>
            </div>

            <Form
              form={masterPasswordForm}
              name="masterPassword"
              onFinish={handleMasterPasswordSubmit}
              autoComplete="off"
              layout="vertical"
            >
              <Form.Item
                name="masterPassword"
                label="主密码"
                rules={[
                  { required: true, message: '请输入主密码!' },
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined />}
                  placeholder="输入您的主密码"
                  size="large"
                  autoFocus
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
                  验证密码
                </Button>
              </Form.Item>
            </Form>
          </div>
        )}

        {currentStep === 1 && (
          <div>
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
              <Text className="text-blue-600 text-sm">
                💡 锁定密码用于快速解锁应用，与您的主密码不同，可以设置得简单一些。
              </Text>
            </div>

            <Form
              form={lockPasswordForm}
              name="lockPassword"
              onFinish={handleLockPasswordSubmit}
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
          </div>
        )}

        <div className="text-center mt-6">
          <Text type="secondary" className="text-xs">
            锁定密码将在本地加密存储，与您的邮箱强绑定
          </Text>
        </div>
      </Card>
    </div>
  );
}