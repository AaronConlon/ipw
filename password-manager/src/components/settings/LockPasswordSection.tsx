import React, { useState, useEffect } from 'react';
import { Button, Input, Alert } from 'antd';
import {
  EyeInvisibleOutlined,
  EyeTwoTone,
  LockOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { toast } from 'sonner';
import { CryptoService } from '../../utils/crypto';
import { AuthService } from '../../utils/auth';

export default function LockPasswordSection() {
  const [isEditing, setIsEditing] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [hasLockPassword, setHasLockPassword] = useState(false);

  useEffect(() => {
    const user = AuthService.getUser();
    if (user) {
      const lockPassword = localStorage.getItem(`lock-password-${user.email}`);
      setHasLockPassword(!!lockPassword);
    }
  }, []);

  const handleSave = () => {
    setError('');

    if (!password) {
      setError('请输入解锁密码');
      return;
    }

    if (password !== confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }

    try {
      const user = AuthService.getUser();
      if (user) {
        // 简单保存到localStorage
        localStorage.setItem(`lock-password-${user.email}`, password);
        setHasLockPassword(true);
        handleCancel();
      }
    } catch (error) {
      setError('设置锁定密码失败');
    }
  };

  const handleRemove = () => {
    try {
      const user = AuthService.getUser();
      if (user) {
        localStorage.removeItem(`lock-password-${user.email}`);
        setHasLockPassword(false);
        handleCancel();
      }
    } catch (error) {
      setError('移除锁定密码失败');
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setPassword('');
    setConfirmPassword('');
    setError('');
  };

  if (isEditing) {
    return (
      <div className="border border-gray-200 rounded-lg p-6">
        <div className="mb-6">
          <div className="flex items-center mb-2">
            <LockOutlined className="text-gray-400 mr-2" />
            <h2 className="text-lg font-medium text-gray-900">
              {hasLockPassword ? '修改锁定密码' : '设置锁定密码'}
            </h2>
          </div>
          <p className="text-sm text-gray-600">
            设置锁定密码后，您可以快速锁定应用程序以保护您的数据安全。
          </p>
        </div>

        <div className="space-y-4 max-w-[500px]">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {hasLockPassword ? '新锁定密码' : '锁定密码'}
            </label>
            <Input.Password
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="请输入锁定密码"
              iconRender={(visible) =>
                visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              确认锁定密码
            </label>
            <Input.Password
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="请再次输入锁定密码"
              iconRender={(visible) =>
                visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />
              }
            />
          </div>
        </div>

        {error && (
          <Alert
            message={
              <div className="flex items-center space-x-1">
                <WarningOutlined className="!text-red-500" />
                <span className="text-sm">{error}</span>
              </div>
            }
            type="error"
            className="!my-4 w-max"
          />
        )}

        <div className="flex justify-start space-x-3 mt-6">
          <Button onClick={handleCancel}>取消</Button>
          {hasLockPassword && (
            <Button danger onClick={handleRemove}>
              移除锁定密码
            </Button>
          )}
          <Button type="primary" onClick={handleSave}>
            {hasLockPassword ? '更新' : '设置'}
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
            <LockOutlined className="text-gray-400 mr-2" />
            <h2 className="text-lg font-medium text-gray-900">锁定密码</h2>
          </div>
          <p className="text-sm text-gray-600">
            设置锁定密码后，您可以快速锁定应用程序以保护您的数据安全。
          </p>
        </div>
        <div className="flex items-center space-x-3">
          {hasLockPassword ? (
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
              <span className="text-sm text-gray-900">已设置</span>
            </div>
          ) : (
            <span className="text-sm text-gray-500">未设置</span>
          )}
          <Button onClick={() => setIsEditing(true)}>
            {hasLockPassword ? '修改' : '设置'}
          </Button>
        </div>
      </div>
    </div>
  );
}
