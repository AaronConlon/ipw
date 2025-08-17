import React, { useState } from 'react';
import { Form, Input, Button, Card, Steps, Typography } from 'antd';
import { MailOutlined, LockOutlined, SafetyOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { trpc } from '../utils/trpc';

const { Title, Text } = Typography;

interface EmailForm {
  email: string;
}

interface ResetForm {
  email: string;
  otp: string;
  newPassword: string;
  confirmPassword: string;
}

export default function ForgetPasswordPage() {
  const navigate = useNavigate();
  const [emailForm] = Form.useForm<EmailForm>();
  const [resetForm] = Form.useForm<ResetForm>();
  
  const [currentStep, setCurrentStep] = useState(0);
  const [email, setEmail] = useState('');

  const sendResetEmailMutation = trpc.otp.sendResetEmail.useMutation({
    onSuccess: () => {
      toast.success('重置密码的验证码已发送到您的邮箱');
      setCurrentStep(1);
    },
  });

  const resetPasswordMutation = trpc.otp.resetPassword.useMutation({
    onSuccess: () => {
      toast.success('密码重置成功，请使用新密码登录');
      navigate({ to: '/login' });
    },
  });

  const handleSendEmail = async (values: EmailForm) => {
    setEmail(values.email);
    sendResetEmailMutation.mutate({ email: values.email });
  };

  const handleResetPassword = async (values: ResetForm) => {
    if (values.newPassword !== values.confirmPassword) {
      toast.error('两次输入的密码不一致');
      return;
    }

    resetPasswordMutation.mutate({
      email: email,
      otp: values.otp,
      newPassword: values.newPassword
    });
  };

  const steps = [
    {
      title: '输入邮箱',
      description: '输入您的注册邮箱'
    },
    {
      title: '验证邮箱',
      description: '输入邮箱验证码'
    }
  ];

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50">
      <Card className="w-96">
        <div className="mb-6">
          <Link to="/login" className="inline-flex items-center text-blue-600 hover:text-blue-800 mb-4">
            <ArrowLeftOutlined className="mr-2" />
            返回登录
          </Link>
          
          <div className="text-center">
            <Title level={3} className="mb-2">重置密码</Title>
            <Text type="secondary">
              请按照以下步骤重置您的密码
            </Text>
          </div>
        </div>

        <Steps current={currentStep} items={steps} className="mb-6" />

        {currentStep === 0 && (
          <Form
            form={emailForm}
            name="sendEmail"
            onFinish={handleSendEmail}
            autoComplete="off"
            layout="vertical"
          >
            <Form.Item
              name="email"
              label="邮箱地址"
              rules={[
                { required: true, message: '请输入邮箱!' },
                { type: 'email', message: '请输入有效的邮箱地址!' },
              ]}
            >
              <Input
                prefix={<MailOutlined />}
                placeholder="输入您的注册邮箱"
                size="large"
              />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                loading={sendResetEmailMutation.isPending}
                size="large"
                block
              >
                发送验证码
              </Button>
            </Form.Item>
          </Form>
        )}

        {currentStep === 1 && (
          <Form
            form={resetForm}
            name="resetPassword"
            onFinish={handleResetPassword}
            autoComplete="off"
            layout="vertical"
          >
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
              <Text className="text-blue-600 text-sm">
                验证码已发送到：{email}
              </Text>
            </div>

            <Form.Item
              name="otp"
              label="邮箱验证码"
              rules={[
                { required: true, message: '请输入验证码!' },
                { len: 6, message: '验证码为6位数字!' },
              ]}
            >
              <Input
                prefix={<SafetyOutlined />}
                placeholder="输入6位验证码"
                size="large"
                maxLength={6}
              />
            </Form.Item>

            <Form.Item
              name="newPassword"
              label="新密码"
              rules={[
                { required: true, message: '请输入新密码!' },
                { min: 6, message: '密码至少6位!' },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="输入新密码"
                size="large"
              />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label="确认新密码"
              rules={[
                { required: true, message: '请确认新密码!' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('newPassword') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error('两次输入的密码不一致!'));
                  },
                }),
              ]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="再次输入新密码"
                size="large"
              />
            </Form.Item>

            <Form.Item className="mb-2">
              <Button
                type="primary"
                htmlType="submit"
                loading={resetPasswordMutation.isPending}
                size="large"
                block
              >
                重置密码
              </Button>
            </Form.Item>

            <Form.Item className="mb-0">
              <Button
                type="text"
                onClick={() => {
                  setCurrentStep(0);
                  resetForm.resetFields();
                }}
                size="large"
                block
                className="text-gray-500"
              >
                重新输入邮箱
              </Button>
            </Form.Item>
          </Form>
        )}

        <div className="text-center mt-6">
          <Text type="secondary" className="text-xs">
            验证码10分钟内有效，如未收到请检查垃圾邮件
          </Text>
        </div>
      </Card>
    </div>
  );
}