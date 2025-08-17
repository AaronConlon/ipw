import React, { useState, Suspense, useEffect } from 'react'
import { Button, Empty, Spin } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import MainLayout from '../layouts/MainLayout'
import { trpc } from '../utils/trpc'
import { toast } from 'sonner'
import { useSearch, useNavigate } from '@tanstack/react-router'
import GroupsSidebar from '../components/dashboard/GroupsSidebar'
import DashboardToolbar from '../components/dashboard/DashboardToolbar'
import PasswordList from '../components/dashboard/PasswordList'
import CreateGroupModal from '../components/dashboard/CreateGroupModal'

interface Group {
  key: string
  name: string
  count: number
}

interface DashboardPageProps {
  shouldShowSetLockPasswordModal?: boolean
}

export default function DashboardPage({ shouldShowSetLockPasswordModal }: DashboardPageProps) {
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')
  const navigate = useNavigate()
  const searchParams = useSearch({ from: '/dashboard' })
  const { group: activeGroup = '', search = '', page = 1, pageSize = 20 } = searchParams

  // 获取分组数据
  const { data: groupsData = [], refetch: refetchGroups } = trpc.passwords.getGroups.useQuery()
  
  // 创建群组
  const createGroupMutation = trpc.passwords.createGroup.useMutation({
    onSuccess: () => {
      refetchGroups()
      setShowCreateGroupModal(false)
      setNewGroupName('')
      // 不显示toast，按要求删除
    },
    onError: (error) => {
      toast.error(error.message || '创建群组失败')
    }
  })
  

  // 构建分组显示数据
  const totalCount = groupsData.reduce((sum, group) => sum + group.count, 0)
  const groups: Group[] = [
    { key: 'all', name: 'All Items', count: totalCount },
    ...groupsData.map(group => ({
      key: group.group_name,
      name: group.group_name,
      count: group.count
    }))
  ]

  // 设置默认活跃群组
  useEffect(() => {
    if (groups.length > 0 && !activeGroup) {
      navigate({ 
        to: '/dashboard', 
        search: { ...searchParams, group: groups[0].key } 
      })
    }
  }, [groups, activeGroup, navigate, searchParams])

  const handleCreateGroup = () => {
    if (newGroupName.trim()) {
      createGroupMutation.mutate({ groupName: newGroupName.trim() })
    }
  }
  

  const handleGroupSelect = (groupKey: string) => {
    // 切换群组时重置搜索条件和分页
    navigate({ 
      to: '/dashboard', 
      search: { group: groupKey, search: '', page: 1, pageSize: 20 } 
    })
  }

  // 如果没有群组，显示空状态
  if (groups.length === 0) {
    return (
      <MainLayout shouldShowSetLockPasswordModal={shouldShowSetLockPasswordModal}>
        <div className="flex items-center justify-center h-full">
          <div className="text-center max-w-md">
            <Empty
              description={
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">还没有密码组</h3>
                  <p className="text-gray-600">创建您的第一个密码组来开始管理密码</p>
                </div>
              }
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            >
              <Button 
                type="primary" 
                size="large"
                icon={<PlusOutlined />}
                onClick={() => setShowCreateGroupModal(true)}
                loading={createGroupMutation.isPending}
              >
                创建密码组
              </Button>
            </Empty>
          </div>
        </div>

        {/* Create Group Modal */}
        {showCreateGroupModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg w-96 p-6">
              <div className="mb-4">
                <h3 className="text-lg font-medium text-gray-900 mb-2">创建新群组</h3>
                <p className="text-sm text-gray-600">请输入群组名称</p>
              </div>
              
              <div className="mb-6">
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  placeholder="群组名称"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleCreateGroup()
                    } else if (e.key === 'Escape') {
                      setShowCreateGroupModal(false)
                      setNewGroupName('')
                    }
                  }}
                />
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setShowCreateGroupModal(false)
                    setNewGroupName('')
                  }}
                  className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  onClick={handleCreateGroup}
                  disabled={!newGroupName.trim() || createGroupMutation.isPending}
                  className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  {createGroupMutation.isPending ? '创建中...' : '创建'}
                </button>
              </div>
            </div>
          </div>
        )}
      </MainLayout>
    )
  }

  // 有群组时显示正常的Dashboard布局
  return (
    <MainLayout shouldShowSetLockPasswordModal={shouldShowSetLockPasswordModal}>
      <div className="flex h-full">
        <GroupsSidebar
          groups={groups}
          activeGroup={activeGroup || ''}
          onGroupSelect={handleGroupSelect}
          onCreateGroup={() => setShowCreateGroupModal(true)}
          refetchGroups={refetchGroups}
        />

        {/* Main Content */}
        <div className="flex-1 flex flex-col bg-white">
          <DashboardToolbar activeGroup={activeGroup || ''} />

          {/* 密码列表 */}
          <div className="flex-1 p-6 overflow-y-auto">
            {activeGroup && (
              <Suspense 
                fallback={
                  <div className="flex items-center justify-center h-96">
                    <Spin size="large" tip="正在加载密码数据..." />
                  </div>
                }
              >
                <PasswordList activeGroup={activeGroup} />
              </Suspense>
            )}
          </div>
        </div>
      </div>

      <CreateGroupModal
        isOpen={showCreateGroupModal}
        newGroupName={newGroupName}
        onClose={() => {
          setShowCreateGroupModal(false)
          setNewGroupName('')
        }}
        onGroupNameChange={setNewGroupName}
        onCreateGroup={handleCreateGroup}
        isCreating={createGroupMutation.isPending}
      />
    </MainLayout>
  )
}