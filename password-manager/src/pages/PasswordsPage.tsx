import React, { useState } from 'react'
import {
  Table,
  Button,
  Input,
  Space,
  Modal,
  Form,
  Popconfirm,
  Typography,
  Tag,
  Tooltip
} from 'antd'
import { toast } from 'sonner'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
  CopyOutlined
} from '@ant-design/icons'
import { trpc } from '../utils/trpc'
import { useAuth } from '../hooks/useAuth'

const { Text } = Typography
const { Search } = Input

interface PasswordEntry {
  id: string
  title: string
  username: string | null
  password: string
  url: string | null
  notes: string | null
  created_at: string
}

interface PasswordFormData {
  title: string
  username?: string
  password: string
  url?: string
  notes?: string
}

export default function PasswordsPage() {
  const { user } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([])
  const [isModalVisible, setIsModalVisible] = useState(false)
  const [editingPassword, setEditingPassword] = useState<PasswordEntry | null>(null)
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set())
  const [form] = Form.useForm<PasswordFormData>()

  // Queries
  const { data: passwords = [], refetch, isLoading } = trpc.passwords.searchPasswords.useQuery({
    query: searchQuery || undefined
  })

  // Mutations
  const createMutation = trpc.passwords.createPassword.useMutation({
    onSuccess: () => {
      toast.success('密码添加成功')
      setIsModalVisible(false)
      form.resetFields()
      refetch()
    }
  })

  const updateMutation = trpc.passwords.updatePassword.useMutation({
    onSuccess: () => {
      toast.success('密码更新成功')
      setIsModalVisible(false)
      setEditingPassword(null)
      form.resetFields()
      refetch()
    }
  })

  const deleteMutation = trpc.passwords.deletePassword.useMutation({
    onSuccess: () => {
      toast.success('密码删除成功')
      refetch()
    }
  })

  const bulkDeleteMutation = trpc.passwords.deletePasswords.useMutation({
    onSuccess: (data) => {
      toast.success(`成功删除 ${data.deletedCount} 条记录`)
      setSelectedRowKeys([])
      refetch()
    }
  })

  const handleCreate = () => {
    setEditingPassword(null)
    setIsModalVisible(true)
    form.resetFields()
  }

  const handleEdit = (record: PasswordEntry) => {
    setEditingPassword(record)
    setIsModalVisible(true)
    form.setFieldsValue({
      title: record.title,
      username: record.username || '',
      password: record.password,
      url: record.url || '',
      notes: record.notes || ''
    })
  }

  const handleSubmit = async (values: PasswordFormData) => {
    if (editingPassword) {
      updateMutation.mutate({
        id: editingPassword.id,
        ...values
      })
    } else {
      createMutation.mutate(values)
    }
  }

  const handleDelete = (id: string) => {
    deleteMutation.mutate({ id })
  }

  const handleBulkDelete = () => {
    bulkDeleteMutation.mutate({ ids: selectedRowKeys })
  }

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswords(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text)
      message.success(`${type}已复制到剪贴板`)
    } catch (error) {
      message.error('复制失败')
    }
  }

  const columns = [
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      width: 200,
      render: (text: string) => <Text strong>{text}</Text>
    },
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      width: 150,
      render: (text: string | null) => text ? (
        <Space>
          <Text copyable={{ text }}>{text}</Text>
        </Space>
      ) : <Text type="secondary">-</Text>
    },
    {
      title: '密码',
      dataIndex: 'password',
      key: 'password',
      width: 120,
      render: (text: string, record: PasswordEntry) => (
        <Space>
          <Text
            style={{ fontFamily: 'monospace' }}
            code={visiblePasswords.has(record.id)}
          >
            {visiblePasswords.has(record.id) ? text : '••••••••'}
          </Text>
          <Button
            type="text"
            size="small"
            icon={visiblePasswords.has(record.id) ? <EyeInvisibleOutlined /> : <EyeOutlined />}
            onClick={() => togglePasswordVisibility(record.id)}
          />
          <Button
            type="text"
            size="small"
            icon={<CopyOutlined />}
            onClick={() => copyToClipboard(text, '密码')}
          />
        </Space>
      )
    },
    {
      title: 'URL',
      dataIndex: 'url',
      key: 'url',
      width: 200,
      render: (text: string | null) => text ? (
        <a href={text} target="_blank" rel="noopener noreferrer">
          {text}
        </a>
      ) : <Text type="secondary">-</Text>
    },
    {
      title: '备注',
      dataIndex: 'notes',
      key: 'notes',
      render: (text: string | null) => text ? (
        <Tooltip title={text}>
          <Text ellipsis style={{ maxWidth: 100 }}>
            {text}
          </Text>
        </Tooltip>
      ) : <Text type="secondary">-</Text>
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 120,
      render: (text: string) => new Date(text).toLocaleDateString()
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      render: (_: any, record: PasswordEntry) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          />
          <Popconfirm
            title="确认删除"
            description="确定要删除这个密码吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确认"
            cancelText="取消"
          >
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
            />
          </Popconfirm>
        </Space>
      )
    }
  ]

  const rowSelection = {
    selectedRowKeys,
    onChange: (newSelectedRowKeys: React.Key[]) => {
      setSelectedRowKeys(newSelectedRowKeys as string[])
    }
  }

  return (
    <div>
      <div className="mb-4 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold">密码管理</h2>
          <Text type="secondary">
            共 {passwords.length} 条记录
            {user?.role === 'admin' && (
              <Tag color="red" className="ml-2">管理员视图</Tag>
            )}
          </Text>
        </div>
        <Space>
          {selectedRowKeys.length > 0 && (
            <Popconfirm
              title="批量删除"
              description={`确定要删除选中的 ${selectedRowKeys.length} 条记录吗？`}
              onConfirm={handleBulkDelete}
              okText="确认"
              cancelText="取消"
            >
              <Button danger>
                删除选中 ({selectedRowKeys.length})
              </Button>
            </Popconfirm>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
            添加密码
          </Button>
        </Space>
      </div>

      <div className="mb-4">
        <Search
          placeholder="搜索标题、用户名或URL"
          allowClear
          enterButton={<SearchOutlined />}
          size="large"
          onSearch={setSearchQuery}
          onChange={(e) => !e.target.value && setSearchQuery('')}
        />
      </div>

      <Table
        columns={columns}
        dataSource={passwords}
        rowKey="id"
        loading={isLoading}
        rowSelection={rowSelection}
        pagination={{
          total: passwords.length,
          pageSize: 20,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total, range) => `${range[0]}-${range[1]} 共 ${total} 条`
        }}
      />

      <Modal
        title={editingPassword ? '编辑密码' : '添加密码'}
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false)
          setEditingPassword(null)
          form.resetFields()
        }}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          autoComplete="off"
        >
          <Form.Item
            name="title"
            label="标题"
            rules={[{ required: true, message: '请输入标题' }]}
          >
            <Input placeholder="例如：Gmail、GitHub等" />
          </Form.Item>

          <Form.Item
            name="username"
            label="用户名"
          >
            <Input placeholder="用户名或邮箱" />
          </Form.Item>

          <Form.Item
            name="password"
            label="密码"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password placeholder="密码" />
          </Form.Item>

          <Form.Item
            name="url"
            label="网站地址"
          >
            <Input placeholder="https://example.com" />
          </Form.Item>

          <Form.Item
            name="notes"
            label="备注"
          >
            <Input.TextArea rows={3} placeholder="备注信息" />
          </Form.Item>

          <Form.Item className="mb-0">
            <Space className="w-full justify-end">
              <Button onClick={() => setIsModalVisible(false)}>
                取消
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={createMutation.isPending || updateMutation.isPending}
              >
                {editingPassword ? '更新' : '添加'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}