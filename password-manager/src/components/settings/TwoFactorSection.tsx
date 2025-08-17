import React, { useState } from 'react';
import { Button, Form, Input, Steps, Typography, Alert } from 'antd';
import {
  LockOutlined,
  SafetyOutlined,
  QrcodeOutlined,
} from '@ant-design/icons';
import { toast } from 'sonner';
import { trpc } from '../../utils/trpc';
import { CryptoService } from '../../utils/crypto';
import { AuthService } from '../../utils/auth';
import { CopyToClipboard } from '@ipw-workspace/shared-components';

const { Title, Text, Paragraph } = Typography;

interface PasswordForm {
  password: string;
}

interface TOTPCodeForm {
  totpCode: string;
}

export default function TwoFactorSection() {
  const [passwordForm] = Form.useForm<PasswordForm>();
  const [totpForm] = Form.useForm<TOTPCodeForm>();

  const [isEditing, setIsEditing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [setupData, setSetupData] = useState<any>(null);

  const totpStatusQuery = trpc.totp.status.useQuery();

  const setupTOTPMutation = trpc.totp.setup.useMutation({
    onSuccess: (data) => {
      setSetupData(data);
      setCurrentStep(1);
      toast.success('TOTP 密钥已生成');
    },
    onError: (error) => {
      toast.error(error.message || '启用两步验证失败');
    },
  });

  const enableTOTPMutation = trpc.totp.enable.useMutation({
    onSuccess: () => {
      toast.success('Two-factor authentication 已启用');
      handleCancel();
      totpStatusQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message || '启用两步验证失败');
    },
  });

  const disableTOTPMutation = trpc.totp.disable.useMutation({
    onSuccess: () => {
      toast.success('Two-factor authentication 已禁用');
      handleCancel();
      totpStatusQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message || '禁用两步验证失败');
    },
  });

  const handlePasswordSubmit = async (values: PasswordForm) => {
    try {
      const user = AuthService.getUser();
      if (!user) {
        toast.error('用户信息不存在');
        return;
      }

      // 生成密码哈希
      const encryptedPassword = await CryptoService.generatePasswordHash(
        values.password,
        user.email
      );

      if (isEnabled) {
        disableTOTPMutation.mutate({ password: encryptedPassword });
      } else {
        setupTOTPMutation.mutate({ password: encryptedPassword });
      }
    } catch (error) {
      console.error('Password encryption error:', error);
      toast.error('密码处理失败');
    }
  };

  const handleTOTPSubmit = (values: TOTPCodeForm) => {
    enableTOTPMutation.mutate({ totpCode: values.totpCode });
  };

  const handleCancel = () => {
    setIsEditing(false);
    setCurrentStep(0);
    setSetupData(null);
    passwordForm.resetFields();
    totpForm.resetFields();
  };

  const steps = [
    { title: '验证密码', description: '确认身份' },
    { title: '设置认证器', description: '扫描二维码并验证' },
  ];

  const isEnabled = totpStatusQuery.data?.enabled;

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="max-w-[400px]">
            <Form
              form={passwordForm}
              onFinish={handlePasswordSubmit}
              layout="vertical"
            >
              <Form.Item
                name="password"
                label="当前密码"
                rules={[{ required: true, message: '请输入当前密码!' }]}
              >
                <Input.Password
                  prefix={<LockOutlined />}
                  placeholder="输入当前密码"
                  size="large"
                  className="max-w-[300px]"
                />
              </Form.Item>

              <div className="flex justify-start space-x-3">
                <Button onClick={handleCancel}>取消</Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={
                    setupTOTPMutation.isPending || disableTOTPMutation.isPending
                  }
                >
                  {isEnabled ? '禁用' : '继续'}
                </Button>
              </div>
            </Form>
          </div>
        );

      case 1:
        return (
          <div className="max-w-[600px]">
            <div className="mb-6">
              <Title level={4}>设置认证器</Title>
              <Text type="secondary">
                使用认证器应用扫描二维码或手动输入密钥
              </Text>
            </div>

            {/* 二维码和密钥在一行显示 */}
            <div className="flex flex-col gap-6 mb-6">
              {/* 二维码部分 */}
              <div className="flex-shrink-0">
                {setupData?.qrCodeUrl && (
                  <img
                    src={setupData.qrCodeUrl}
                    alt="TOTP QR Code"
                    width={160}
                    height={160}
                    style={{ border: '1px solid #d9d9d9', borderRadius: '8px' }}
                  />
                )}
              </div>

              {/* 手动输入密钥部分 */}
              <div className="flex-1 min-w-0">
                <div className="mb-3">
                  <Text strong className="text-sm text-gray-700">
                    手动输入密钥：
                  </Text>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <div className="flex items-center justify-between gap-2">
                    <Text code className="text-xs break-all flex-1 font-mono">
                      {setupData?.secret}
                    </Text>
                    <CopyToClipboard
                      text={setupData?.secret || ''}
                      onCopySuccess={() => toast.success('密钥已复制到剪贴板')}
                      size={32}
                      className="flex-shrink-0 p-1"
                    />
                  </div>
                </div>
              </div>
            </div>

            <Form form={totpForm} onFinish={handleTOTPSubmit} layout="vertical">
              <Form.Item
                name="totpCode"
                label="验证码"
                rules={[
                  { required: true, message: '请输入验证码!' },
                  { len: 6, message: '验证码必须为6位数字!' },
                ]}
              >
                <Input
                  placeholder="输入6位验证码"
                  size="large"
                  maxLength={6}
                  className="max-w-[200px]"
                />
              </Form.Item>

              <Alert
                message="重要提示"
                description="启用两步验证后，如果丢失设备，请联系管理员进行重置。"
                type="info"
                showIcon
                className="!mb-6 max-w-[500px]"
              />

              <div className="flex justify-start space-x-3">
                <Button onClick={handleCancel}>取消</Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={enableTOTPMutation.isPending}
                >
                  启用
                </Button>
              </div>
            </Form>
          </div>
        );

      default:
        return null;
    }
  };

  if (isEditing) {
    return (
      <div className="border border-gray-200 rounded-lg p-6">
        <div className="mb-6">
          <div className="flex items-center mb-2">
            <QrcodeOutlined className="text-gray-400 mr-2" />
            <h2 className="text-lg font-medium text-gray-900">
              {isEnabled ? '禁用两步验证' : '启用两步验证'}
            </h2>
          </div>
          <p className="text-sm text-gray-600">
            {isEnabled
              ? '禁用后，您的账户安全性将降低。'
              : '我们建议启用两步验证来增强您的账户安全性。'}
          </p>
        </div>

        {!isEnabled && (
          <div className="mb-6">
            <Steps current={currentStep} items={steps} size="small" />
          </div>
        )}

        {renderStepContent()}
      </div>
    );
  }

  return (
    <div className="border-b border-gray-200 pb-8">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center mb-2">
            <QrcodeOutlined className="text-gray-400 mr-2" />
            <h2 className="text-lg font-medium text-gray-900">两步验证</h2>
          </div>
          <p className="text-sm text-gray-600">
            我们建议启用两步验证来增强您的账户安全性。
          </p>
        </div>
        <div className="flex items-center space-x-3">
          {isEnabled ? (
            <div className="flex items-center">
              <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center mr-2">
                <svg
                  className="w-3 h-3 text-white"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <span className="text-sm text-gray-900">已启用</span>
            </div>
          ) : (
            <span className="text-sm text-gray-500">未启用</span>
          )}
          <Button onClick={() => setIsEditing(true)}>
            {isEnabled ? '禁用' : '启用'}
          </Button>
        </div>
      </div>
    </div>
  );
}
