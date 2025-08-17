import React, { useState } from 'react'
import {
  Table,
  Input,
  Space,
  Typography,
  Tag,
  Card,
  Statistic,
  Row,
  Col,
  Select
} from 'antd'
import {
  SearchOutlined,
  UserOutlined,
  KeyOutlined,
  CrownOutlined
} from '@ant-design/icons'
import { trpc } from '../utils/trpc'
import { useAuth } from '../hooks/useAuth'

const { Text } = Typography
const { Search } = Input
const { Option } = Select

interface PasswordEntry {
  id: string
  user_id: string
  title: string
  username: string | null
  password: string
  url: string | null
  notes: string | null
  created_at: string
}

export default function AdminPage() {
  const { user } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedUserId, setSelectedUserId] = useState<string | undefined>()

  // 只有管理员可以访问
  if (user?.role !== 'admin') {
    return (
      <div className="text-center py-8">
        <Text type="secondary">您没有权限访问此页面</Text>
      </div>
    )
  }

  // Queries
  const { data: allPasswords = [], isLoading } = trpc.passwords.searchPasswords.useQuery({
    query: searchQuery || undefined,
    userId: selectedUserId
  })

  // 统计数据
  const totalPasswords = allPasswords.length
  const uniqueUsers = new Set(allPasswords.map(p => p.user_id)).size
  const recentPasswords = allPasswords.filter(p => {
    const created = new Date(p.created_at)
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    return created > weekAgo
  }).length

  // 按用户分组统计
  const userStats = allPasswords.reduce((acc, password) => {
    if (!acc[password.user_id]) {
      acc[password.user_id] = 0
    }
    acc[password.user_id]++
    return acc
  }, {} as Record<string, number>)

  const columns = [
    {
      title: '用户ID',
      dataIndex: 'user_id',
      key: 'user_id',
      width: 200,
      render: (text: string) => (
        <Text copyable={{ text }} code>
          {text.substring(0, 8)}...
        </Text>
      )
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      width: 150,
      render: (text: string) => <Text strong>{text}</Text>
    },
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      width: 150,
      render: (text: string | null) => text || <Text type="secondary">-</Text>
    },
    {
      title: '密码',
      dataIndex: 'password',
      key: 'password',
      width: 120,
      render: () => <Text code>••••••••</Text> // 管理员也不直接显示密码
    },
    {
      title: 'URL',
      dataIndex: 'url',
      key: 'url',
      width: 200,
      render: (text: string | null) => text ? (
        <a href={text} target="_blank" rel="noopener noreferrer">
          {text.length > 30 ? `${text.substring(0, 30)}...` : text}
        </a>
      ) : <Text type="secondary">-</Text>
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 120,
      render: (text: string) => new Date(text).toLocaleDateString()
    }
  ]

  // 用户选项
  const userOptions = Object.entries(userStats).map(([userId, count]) => ({
    value: userId,
    label: `${userId.substring(0, 8)}... (${count} 条记录)`
  }))

  return (
    <div>
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-4">
          <CrownOutlined className="text-red-500" />
          <h2 className="text-xl font-semibold">管理员面板</h2>
          <Tag color="red">Admin Only</Tag>
        </div>
        
        <Row gutter={16} className="mb-6">
          <Col span={8}>
            <Card>
              <Statistic
                title="总密码数"
                value={totalPasswords}
                prefix={<KeyOutlined />}
                valueStyle={{ color: '#1890ff' }}
              />
            </Card>
          </Col>
          <Col span={8}>
            <Card>
              <Statistic
                title="用户数"
                value={uniqueUsers}
                prefix={<UserOutlined />}
                valueStyle={{ color: '#52c41a' }}
              />
            </Card>
          </Col>
          <Col span={8}>
            <Card>
              <Statistic
                title="本周新增"
                value={recentPasswords}
                prefix={<KeyOutlined />}
                valueStyle={{ color: '#faad14' }}
              />
            </Card>
          </Col>
        </Row>
      </div>

      <div className="mb-4">
        <Space size="large" className="w-full">
          <div style={{ flex: 1 }}>
            <Search
              placeholder="搜索标题、用户名或URL"
              allowClear
              enterButton={<SearchOutlined />}
              size="large"
              onSearch={setSearchQuery}
              onChange={(e) => !e.target.value && setSearchQuery('')}
            />
          </div>
          <div style={{ minWidth: 250 }}>
            <Select
              placeholder="筛选用户"
              allowClear
              size="large"
              style={{ width: '100%' }}
              value={selectedUserId}
              onChange={setSelectedUserId}
              showSearch
              optionFilterProp="label"
            >
              {userOptions.map(option => (
                <Option key={option.value} value={option.value} label={option.label}>
                  {option.label}
                </Option>
              ))}
            </Select>
          </div>
        </Space>
      </div>

      <Card>
        <div className="mb-4">
          <Text type="secondary">
            共 {allPasswords.length} 条记录
            {selectedUserId && ` (用户: ${selectedUserId.substring(0, 8)}...)`}
          </Text>
        </div>

        <Table
          columns={columns}
          dataSource={allPasswords}
          rowKey="id"
          loading={isLoading}
          pagination={{
            total: allPasswords.length,
            pageSize: 20,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `${range[0]}-${range[1]} 共 ${total} 条`
          }}
          scroll={{ x: 1000 }}
        />
      </Card>
    </div>
  )
}