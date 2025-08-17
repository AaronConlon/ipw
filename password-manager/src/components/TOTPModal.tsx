import React, { useState } from 'react';
import { Modal, Form, Input, Button, Steps, Typography, Space, Divider, Image } from 'antd';
import { LockOutlined, SafetyOutlined, CopyOutlined } from '@ant-design/icons';
import { toast } from 'sonner';
import { trpc } from '../utils/trpc';

const { Title, Text, Paragraph } = Typography;

interface TOTPModalProps {
  open: boolean;
  onCancel: () => void;
}

interface PasswordForm {
  password: string;
}

interface TOTPCodeForm {
  totpCode: string;
}

export default function TOTPModal({ open, onCancel }: TOTPModalProps) {
  const [passwordForm] = Form.useForm<PasswordForm>();
  const [totpForm] = Form.useForm<TOTPCodeForm>();
  
  const [currentStep, setCurrentStep] = useState(0);
  const [setupData, setSetupData] = useState<any>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);

  const totpStatusQuery = trpc.totp.status.useQuery();
  
  const setupTOTPMutation = trpc.totp.setup.useMutation({
    onSuccess: (data) => {
      setSetupData(data);
      setCurrentStep(1);
      toast.success('TOTP 密钥已生成');
    },
  });

  const enableTOTPMutation = trpc.totp.enable.useMutation({
    onSuccess: (data) => {
      setBackupCodes(data.backupCodes);
      setCurrentStep(2);
      toast.success('Two-factor authentication 已启用');
      totpStatusQuery.refetch();
    },
  });

  const disableTOTPMutation = trpc.totp.disable.useMutation({
    onSuccess: () => {
      toast.success('Two-factor authentication 已禁用');
      handleModalClose();
      totpStatusQuery.refetch();
    },
  });

  const handlePasswordSubmit = (values: PasswordForm) => {
    setupTOTPMutation.mutate({ password: values.password });
  };

  const handleTOTPSubmit = (values: TOTPCodeForm) => {
    enableTOTPMutation.mutate({ totpCode: values.totpCode });
  };

  const handleDisableTOTP = () => {
    Modal.confirm({
      title: '确认禁用 Two-factor authentication',
      content: '禁用后，您的账户安全性将降低。确定要继续吗？',
      onOk: () => {
        const password = passwordForm.getFieldValue('password');
        if (password) {
          disableTOTPMutation.mutate({ password });
        } else {
          message.error('请先输入密码');
        }
      },
    });
  };

  const handleModalClose = () => {
    setCurrentStep(0);
    setSetupData(null);
    setBackupCodes([]);
    passwordForm.resetFields();
    totpForm.resetFields();
    onCancel();
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    message.success('已复制到剪贴板');
  };

  const steps = [
    { title: '验证密码', description: '确认身份' },
    { title: '扫描二维码', description: '添加到认证器' },
    { title: '完成设置', description: '保存备用码' }
  ];

  const isEnabled = totpStatusQuery.data?.enabled;

  return (
    <Modal
      title="Two-factor Authentication"
      open={open}
      onCancel={handleModalClose}
      footer={null}
      width={600}
    >
      {isEnabled ? (
        // 已启用 TOTP 的界面
        <div>
          <div className="text-center mb-6">
            <SafetyOutlined className="text-4xl text-green-500 mb-2" />
            <Title level={4} className="text-green-600 mb-2">Two-factor authentication 已启用</Title>
            <Text type="secondary">您的账户已受到额外保护</Text>
          </div>

          <Form
            form={passwordForm}
            onFinish={() => handleDisableTOTP()}
            layout="vertical"
          >
            <Form.Item
              name="password"
              label="当前密码"
              rules={[{ required: true, message: '请输入当前密码!' }]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="输入当前密码以禁用"
                size="large"
              />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                danger
                htmlType="submit"
                loading={disableTOTPMutation.isPending}
                size="large"
                block
              >
                禁用 Two-factor Authentication
              </Button>
            </Form.Item>
          </Form>
        </div>
      ) : (
        // 设置 TOTP 的界面
        <div>
          <Steps current={currentStep} items={steps} className="mb-6" />

          {currentStep === 0 && (
            <Form
              form={passwordForm}
              onFinish={handlePasswordSubmit}
              layout="vertical"
            >
              <div className="mb-4">
                <Title level={4}>设置 Two-factor Authentication</Title>
                <Text type="secondary">
                  启用后，登录时需要输入来自认证器应用的验证码，大大提高账户安全性。
                </Text>
              </div>

              <Form.Item
                name="password"
                label="当前密码"
                rules={[{ required: true, message: '请输入当前密码!' }]}
              >
                <Input.Password
                  prefix={<LockOutlined />}
                  placeholder="输入当前密码以继续"
                  size="large"
                />
              </Form.Item>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={setupTOTPMutation.isPending}
                  size="large"
                  block
                >
                  开始设置
                </Button>
              </Form.Item>
            </Form>
          )}

          {currentStep === 1 && setupData && (
            <div>
              <Title level={4}>扫描二维码</Title>
              <Text type="secondary" className="block mb-4">
                使用 Google Authenticator、Authy 或其他 TOTP 应用扫描下方二维码
              </Text>

              <div className="text-center mb-4">
                <Image
                  src={setupData.qrCode}
                  alt="TOTP QR Code"
                  width={200}
                  height={200}
                />
              </div>

              <Divider>或手动输入</Divider>

              <div className="mb-4 p-3 bg-gray-50 rounded">
                <Text strong>服务名称：</Text> {setupData.serviceName}
                <br />
                <Text strong>账户：</Text> {setupData.accountName}
                <br />
                <Text strong>密钥：</Text>
                <Space>
                  <Text code copyable={{ text: setupData.manualEntryKey }}>
                    {setupData.manualEntryKey}
                  </Text>
                  <Button
                    type="text"
                    icon={<CopyOutlined />}
                    onClick={() => copyToClipboard(setupData.manualEntryKey)}
                  />
                </Space>
              </div>

              <Form
                form={totpForm}
                onFinish={handleTOTPSubmit}
                layout="vertical"
              >
                <Form.Item
                  name="totpCode"
                  label="验证码"
                  rules={[
                    { required: true, message: '请输入验证码!' },
                    { len: 6, message: '验证码为6位数字!' }
                  ]}
                >
                  <Input
                    prefix={<SafetyOutlined />}
                    placeholder="输入认证器中的6位验证码"
                    size="large"
                    maxLength={6}
                  />
                </Form.Item>

                <Form.Item>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={enableTOTPMutation.isPending}
                    size="large"
                    block
                  >
                    验证并启用
                  </Button>
                </Form.Item>
              </Form>
            </div>
          )}

          {currentStep === 2 && (
            <div>
              <Title level={4} className="text-green-600">设置完成！</Title>
              <Text type="secondary" className="block mb-4">
                Two-factor authentication 已成功启用。请保存以下备用码，当您无法使用认证器时可以使用。
              </Text>

              <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded">
                <Text strong className="text-orange-600">重要：</Text>
                <Text className="text-orange-600 ml-2">
                  请将这些备用码保存在安全的地方，每个备用码只能使用一次。
                </Text>
              </div>

              <div className="mb-4 p-3 bg-gray-50 rounded">
                <div className="grid grid-cols-2 gap-2">
                  {backupCodes.map((code, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-white rounded border">
                      <Text code>{code}</Text>
                      <Button
                        type="text"
                        size="small"
                        icon={<CopyOutlined />}
                        onClick={() => copyToClipboard(code)}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <Space direction="vertical" className="w-full">
                <Button
                  type="primary"
                  onClick={() => copyToClipboard(backupCodes.join('\n'))}
                  icon={<CopyOutlined />}
                  size="large"
                  block
                >
                  复制所有备用码
                </Button>
                <Button
                  onClick={handleModalClose}
                  size="large"
                  block
                >
                  完成设置
                </Button>
              </Space>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}