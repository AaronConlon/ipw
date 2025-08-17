import React from 'react';
import { Form, Input, Button, Card, Tabs } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { useNavigate, Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { trpc } from '../utils/trpc';
import { useAuth } from '../hooks/useAuth';
import { CryptoService } from '../utils/crypto';
import { AuthService } from '../utils/auth';
import { Route } from '../routes/login';

const { TabPane } = Tabs;

interface LoginForm {
  email: string;
  password: string;
}

interface RegisterForm {
  email: string;
  password: string;
  confirmPassword: string;
}

export default function LoginPage() {
  const { isMobile } = Route.useLoaderData();

  const { login } = useAuth();
  const navigate = useNavigate();
  const [loginForm] = Form.useForm<LoginForm>();
  const [registerForm] = Form.useForm<RegisterForm>();

  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: async (data) => {
      login(data, data.token);

      // 每次登录都清空锁定密码，强制用户重新设置
      CryptoService.clearLockPasswordData(data.email);

      navigate({ to: '/dashboard' });
    },
  });

  const registerMutation = trpc.auth.register.useMutation({
    onSuccess: async (data) => {
      login(data, data.token);

      // 注册成功后清空锁定密码（如果有的话）
      CryptoService.clearLockPasswordData(data.email);

      navigate({ to: '/dashboard' });
    },
  });

  const handleLogin = async (values: LoginForm) => {
    try {
      // 派生加密密钥
      const keys = await CryptoService.deriveKeys(
        values.password,
        values.email
      );

      // 立即将主密码保存到内存
      AuthService.setCryptoKeys(keys);

      // 生成登录哈希用于服务器验证
      const passwordHash = await CryptoService.generatePasswordHash(
        values.password,
        values.email
      );

      // 使用哈希密码登录
      loginMutation.mutate({
        email: values.email,
        password: passwordHash,
      });
    } catch (error) {
      toast.error('加密密钥生成失败');
      console.error('Key derivation failed:', error);
    }
  };

  const handleRegister = async (values: RegisterForm) => {
    if (values.password !== values.confirmPassword) {
      toast.error('两次输入的密码不一致');
      return;
    }

    try {
      // 生成登录哈希用于服务器验证
      const passwordHash = await CryptoService.generatePasswordHash(
        values.password,
        values.email
      );

      // 注册用户
      registerMutation.mutate({
        email: values.email,
        password: passwordHash,
      });
    } catch (error) {
      toast.error('密码哈希失败');
      console.error('Password hash failed:', error);
    }
  };

  const desktopBackgroundStyle: React.CSSProperties | undefined = !isMobile
    ? {
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px), radial-gradient(1200px circle at 10% 10%, rgba(59,130,246,0.06), transparent 40%), radial-gradient(800px circle at 90% 20%, rgba(16,185,129,0.05), transparent 35%), linear-gradient(135deg, #0f172a 0%, #0b1220 100%)',
        backgroundSize: '40px 40px, 40px 40px, auto, auto, auto',
        backgroundPosition: '0 0, 0 0, center, center, center',
      }
    : undefined;

  return (
    <div
      className={`flex justify-center items-center min-h-screen ${
        isMobile ? 'bg-gray-50' : 'bg-slate-900'
      }`}
      style={desktopBackgroundStyle}
    >
      {/* 立体效果背景层 */}
      <div className="relative">
        {!isMobile && (
          <>
            {/* 第三层阴影 - 最深最远 */}
            <div
              className="absolute rounded-lg"
              style={{
                width: '400px',
                height: '100%',
                backgroundColor: 'rgba(15, 23, 42, 0.3)', // slate-900/30
                filter: 'blur(12px)', // blur-md
                transform: 'translate(18px, -18px)',
                zIndex: 1,
              }}
            />
            {/* 第二层阴影 - 中等距离 */}
            <div
              className="absolute rounded-lg"
              style={{
                width: '400px',
                height: '100%',
                backgroundColor: 'rgba(30, 41, 59, 0.35)', // slate-800/35
                filter: 'blur(4px)', // blur-sm
                transform: 'translate(12px, -12px)',
                zIndex: 2,
              }}
            />
            {/* 第一层阴影 - 最近 */}
            <div
              className="absolute rounded-lg"
              style={{
                width: '400px',
                height: '100%',
                backgroundColor: 'rgba(51, 65, 85, 0.25)', // slate-700/25
                filter: 'blur(2px)', // blur-xs
                transform: 'translate(6px, -6px)',
                zIndex: 3,
              }}
            />
          </>
        )}
        <Card
          className={`relative ${
            !isMobile
              ? 'transition-all duration-300 hover:shadow-3xl hover:transform hover:-translate-y-1'
              : ''
          }`}
          style={{
            width: '400px',
            zIndex: 10,
            backgroundColor: isMobile ? 'white' : 'rgba(255, 255, 255, 0.95)',
            backdropFilter: isMobile ? 'none' : 'blur(4px)',
            border: isMobile
              ? '1px solid #e5e7eb'
              : '1px solid rgba(255, 255, 255, 0.3)',
            boxShadow: isMobile
              ? '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)'
              : '0 25px 50px -12px rgb(0 0 0 / 0.25)',
          }}
        >
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-bold text-gray-900">IPW 密码管理器</h1>
            <p className="text-gray-600">安全管理您的密码</p>
          </div>

          <Tabs defaultActiveKey="login" centered>
            <TabPane tab="登录" key="login">
              <Form
                form={loginForm}
                name="login"
                onFinish={handleLogin}
                autoComplete="off"
                layout="vertical"
                initialValues={{
                  email: 'rivenqinyy@gmail.com',
                  password: 'Pass1234.',
                }}
              >
                <Form.Item
                  name="email"
                  rules={[
                    { required: true, message: '请输入邮箱!' },
                    { type: 'email', message: '请输入有效的邮箱地址!' },
                  ]}
                >
                  <Input
                    prefix={<MailOutlined />}
                    placeholder="邮箱"
                    size="large"
                  />
                </Form.Item>

                <Form.Item
                  name="password"
                  rules={[{ required: true, message: '请输入密码!' }]}
                >
                  <Input.Password
                    prefix={<LockOutlined />}
                    placeholder="密码"
                    size="large"
                  />
                </Form.Item>

                <Form.Item>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={loginMutation.isPending}
                    size="large"
                    block
                  >
                    登录
                  </Button>
                </Form.Item>

                <Form.Item className="mb-0 text-center">
                  <Link
                    to="/forget-password"
                    className="text-blue-600 hover:text-blue-800"
                  >
                    忘记密码？
                  </Link>
                </Form.Item>
              </Form>
            </TabPane>

            <TabPane tab="注册" key="register">
              <Form
                form={registerForm}
                name="register"
                onFinish={handleRegister}
                autoComplete="off"
                layout="vertical"
              >
                <Form.Item
                  name="email"
                  rules={[
                    { required: true, message: '请输入邮箱!' },
                    { type: 'email', message: '请输入有效的邮箱地址!' },
                  ]}
                >
                  <Input
                    prefix={<MailOutlined />}
                    placeholder="邮箱"
                    size="large"
                  />
                </Form.Item>

                <Form.Item
                  name="password"
                  rules={[
                    { required: true, message: '请输入密码!' },
                    { min: 6, message: '密码至少6位!' },
                  ]}
                >
                  <Input.Password
                    prefix={<LockOutlined />}
                    placeholder="密码"
                    size="large"
                  />
                </Form.Item>

                <Form.Item
                  name="confirmPassword"
                  rules={[
                    { required: true, message: '请确认密码!' },
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (!value || getFieldValue('password') === value) {
                          return Promise.resolve();
                        }
                        return Promise.reject(
                          new Error('两次输入的密码不一致!')
                        );
                      },
                    }),
                  ]}
                >
                  <Input.Password
                    prefix={<LockOutlined />}
                    placeholder="确认密码"
                    size="large"
                  />
                </Form.Item>

                <Form.Item>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={registerMutation.isPending}
                    size="large"
                    block
                  >
                    注册
                  </Button>
                </Form.Item>
              </Form>
            </TabPane>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}
