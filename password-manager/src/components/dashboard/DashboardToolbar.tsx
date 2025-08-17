import React from 'react'
import { Button, Space, Typography } from 'antd'
import {
  PlusOutlined,
  DownloadOutlined,
  UploadOutlined
} from '@ant-design/icons'
import SearchComponent from './SearchComponent'

const { Title, Text } = Typography

interface DashboardToolbarProps {
  activeGroup: string
}

export default function DashboardToolbar({ activeGroup }: DashboardToolbarProps) {
  return (
    <div className="border-b border-gray-200 p-6">
      <div className="flex items-center justify-between">
        <div>
          <Title level={3} className="m-0">
            {activeGroup === 'all' ? '所有密码' : activeGroup}
          </Title>
          <Text className="text-gray-500">
            管理您的密码条目
          </Text>
        </div>
        
        <Space>
          <Button icon={<UploadOutlined />}>
            导入
          </Button>
          <Button icon={<DownloadOutlined />}>
            导出
          </Button>
          <Button type="primary" icon={<PlusOutlined />}>
            添加密码
          </Button>
        </Space>
      </div>

      {/* 搜索栏 */}
      <SearchComponent />
    </div>
  )
}