import React from 'react'
import {
  Table,
  Button,
  Typography,
  Card,
  Empty,
  Tag,
  Spin
} from 'antd'
import {
  PlusOutlined,
  LinkOutlined,
  UserOutlined,
  KeyOutlined,
  FileTextOutlined,
  QrcodeOutlined
} from '@ant-design/icons'
import { trpc } from '../../utils/trpc'
import { useSearch, useNavigate } from '@tanstack/react-router'

const { Text } = Typography

interface PasswordItem {
  id: string
  title: string
  url: string | null
  username: string | null
  password: string
  notes: string | null
  otpauth: string | null
  group_name: string
  created_at: string
}

interface PasswordListProps {
  activeGroup: string
}

export default function PasswordList({ activeGroup }: PasswordListProps) {
  const navigate = useNavigate()
  const searchParams = useSearch({ from: '/dashboard' })
  const { page = 1, pageSize = 20, search = '' } = searchParams

  const { data: passwordData, isLoading } = trpc.passwords.getPasswordsByGroupPaginated.useQuery({
    groupName: activeGroup,
    page,
    pageSize,
    search: search || undefined
  })

  const columns = [
    {
      title: '网站',
      dataIndex: 'title',
      key: 'title',
      render: (title: string, record: PasswordItem) => {
        let displayTitle = title
        try {
          const parsed = JSON.parse(title)
          displayTitle = parsed.encryptedString ? '***' : title
        } catch {
          displayTitle = title
        }
        
        return (
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
              <LinkOutlined className="text-gray-400" />
            </div>
            <div>
              <Text className="font-medium">{displayTitle}</Text>
              {record.url && (
                <div>
                  <Text className="text-xs text-gray-500">***</Text>
                </div>
              )}
            </div>
          </div>
        )
      },
    },
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      render: (username: string | null) => {
        let displayUsername = '—'
        if (username) {
          try {
            const parsed = JSON.parse(username)
            displayUsername = parsed.encryptedString ? '***' : username
          } catch {
            displayUsername = username
          }
        }
        
        return (
          <div className="flex items-center space-x-2">
            <UserOutlined className="text-gray-400" />
            <Text className="text-sm">{displayUsername}</Text>
          </div>
        )
      },
    },
    {
      title: '密码',
      dataIndex: 'password',
      key: 'password',
      render: () => (
        <div className="flex items-center space-x-2">
          <KeyOutlined className="text-gray-400" />
          <Text className="text-sm">***************</Text>
        </div>
      ),
    },
    {
      title: '备注',
      dataIndex: 'notes',
      key: 'notes',
      render: (notes: string | null) => {
        if (!notes) {
          return <Text className="text-sm text-gray-400">—</Text>
        }
        
        let displayNotes = notes
        try {
          const parsed = JSON.parse(notes)
          displayNotes = parsed.encryptedString ? '***' : notes
        } catch {
          displayNotes = notes
        }
        
        return (
          <div className="flex items-center space-x-2">
            <FileTextOutlined className="text-gray-400" />
            <Text className="text-sm truncate max-w-32">{displayNotes}</Text>
          </div>
        )
      },
    },
    {
      title: '2FA',
      dataIndex: 'otpauth',
      key: 'otpauth',
      render: (otpauth: string | null) => (
        otpauth ? (
          <Tag color="green" icon={<QrcodeOutlined />}>
            已启用
          </Tag>
        ) : (
          <Text className="text-sm text-gray-400">—</Text>
        )
      ),
    },
  ]

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spin size="large" tip="正在加载密码数据..." />
      </div>
    )
  }

  if (!passwordData || passwordData.data.length === 0) {
    return (
      <div className="flex items-center justify-center h-96">
        <Empty
          description="暂无密码数据"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        >
          <Button type="primary" icon={<PlusOutlined />}>
            添加第一个密码
          </Button>
        </Empty>
      </div>
    )
  }

  return (
    <Card className="shadow-sm">
      <Table
        columns={columns}
        dataSource={passwordData.data}
        rowKey="id"
        pagination={{
          current: page,
          pageSize: pageSize,
          total: passwordData.total,
          showSizeChanger: true,
          pageSizeOptions: ['20', '50', '100'],
          showQuickJumper: true,
          showTotal: (total, range) => `${range[0]}-${range[1]} 共 ${total} 条记录`,
          onChange: (newPage, newPageSize) => {
            navigate({ 
              to: '/dashboard', 
              search: { ...searchParams, page: newPage, pageSize: newPageSize } 
            })
          },
        }}
        onRow={(record) => ({
          onClick: () => {
            console.log('Clicked password:', record)
          },
          className: 'cursor-pointer hover:bg-gray-50'
        })}
      />
    </Card>
  )
}