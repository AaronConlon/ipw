import React, { useState } from 'react';
import { Button, Input, Alert } from 'antd';
import {
  EyeInvisibleOutlined,
  EyeTwoTone,
  KeyOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { trpc } from '../../utils/trpc';
import { toast } from 'sonner';
import { CryptoService } from '../../utils/crypto';
import { AuthService } from '../../utils/auth';

export default function ChangePasswordSection() {
  const [isEditing, setIsEditing] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  // Debug: Check current user info
  const { data: currentUser } = trpc.auth.me.useQuery();
  const localUser = AuthService.getUser();

  const changePasswordMutation = trpc.auth.changePassword.useMutation({
    onSuccess: () => {
      toast.success('密码修改成功');
      setIsEditing(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setError('');
    },
    onError: (error) => {
      toast.error(error.message || '修改密码失败');
      setError(error.message);
    },
  });

  const handleSave = async () => {
    setError('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('请填写所有字段');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('新密码和确认密码不一致');
      return;
    }

    if (newPassword.length < 8) {
      setError('新密码长度至少为 8 位');
      return;
    }

    try {
      const user = AuthService.getUser();
      if (!user) {
        setError('用户信息不存在');
        return;
      }

      // 生成密码哈希
      const encryptedCurrentPassword = await CryptoService.generatePasswordHash(
        currentPassword,
        user.email
      );
      const encryptedNewPassword = await CryptoService.generatePasswordHash(
        newPassword,
        user.email
      );

      await changePasswordMutation.mutateAsync({
        currentPassword: encryptedCurrentPassword,
        newPassword: encryptedNewPassword,
      });
    } catch (error) {
      console.error('Change password error:', error);
      toast.error('修改密码失败');
      setError('修改密码失败');
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
  };

  const getPasswordStrength = (password: string) => {
    if (password.length === 0) return { level: 0, text: '', color: '' };
    if (password.length < 6)
      return { level: 1, text: 'Weak', color: 'text-red-600' };
    if (password.length < 8)
      return { level: 2, text: 'Fair', color: 'text-yellow-600' };
    if (password.length < 12)
      return { level: 3, text: 'Good', color: 'text-blue-600' };
    return { level: 4, text: 'Very secure', color: 'text-green-600' };
  };

  const strength = getPasswordStrength(newPassword);

  if (isEditing) {
    return (
      <div className="border border-gray-200 rounded-lg p-6">
        <div className="mb-6">
          <div className="flex items-center mb-2">
            <KeyOutlined className="text-gray-400 mr-2" />
            <h2 className="text-lg font-medium text-gray-900">修改密码</h2>
          </div>
          <p className="text-sm text-gray-600">
            设置一个强密码来保护您的账户安全。
          </p>
          {/* Debug info */}
          {(currentUser || localUser) && (
            <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs space-y-1">
              <div><strong>调试信息:</strong></div>
              {currentUser && <div>• tRPC用户邮箱: {currentUser.email}</div>}
              {localUser && <div>• 本地用户邮箱: {localUser.email}</div>}
              <button 
                onClick={() => {
                  // 检查 token 存储位置
                  const sessionToken = sessionStorage.getItem('auth-token');
                  const localToken = localStorage.getItem('auth-token');
                  console.log('Session token:', !!sessionToken);
                  console.log('Local token:', !!localToken);
                  
                  // 清除所有认证相关数据
                  sessionStorage.clear();
                  localStorage.removeItem('auth-token');
                  window.location.href = '/login';
                }}
                className="mt-1 px-2 py-1 bg-yellow-200 hover:bg-yellow-300 rounded text-xs"
              >
                清除缓存并重新登录
              </button>
            </div>
          )}
        </div>

        <div className="space-y-4 max-w-[500px]">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              当前密码
            </label>
            <Input.Password
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="请输入当前密码"
              iconRender={(visible) =>
                visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              新密码
            </label>
            <Input.Password
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="请输入新密码（至少8位）"
              iconRender={(visible) =>
                visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />
              }
            />
            {newPassword && (
              <div className="mt-1 flex items-center space-x-2">
                <div className="flex space-x-1">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`h-1 w-6 rounded ${
                        level <= strength.level
                          ? strength.level === 1
                            ? 'bg-red-500'
                            : strength.level === 2
                            ? 'bg-yellow-500'
                            : strength.level === 3
                            ? 'bg-blue-500'
                            : 'bg-green-500'
                          : 'bg-gray-200'
                      }`}
                    />
                  ))}
                </div>
                <span className={`text-xs ${strength.color}`}>
                  {strength.text}
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              确认新密码
            </label>
            <Input.Password
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="请再次输入新密码"
              iconRender={(visible) =>
                visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />
              }
            />
          </div>
        </div>

        {error && (
          <div className="my-2 max-w-[500px]">
            <Alert icon={<WarningOutlined />} message={error} type="error" />
          </div>
        )}

        <div className="flex justify-start space-x-3 mt-6">
          <Button onClick={handleCancel}>取消</Button>
          <Button
            type="primary"
            onClick={handleSave}
            loading={changePasswordMutation.isPending}
          >
            保存
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="border-b border-gray-200 pb-8">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center mb-2">
            <KeyOutlined className="text-gray-400 mr-2" />
            <h2 className="text-lg font-medium text-gray-900">密码</h2>
          </div>
          <p className="text-sm text-gray-600">
            设置一个强密码来保护您的账户安全。
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-gray-400">••••••••••••</span>
          <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">
            ✓ Very secure
          </span>
          <Button onClick={() => setIsEditing(true)}>编辑</Button>
        </div>
      </div>
    </div>
  );
}
