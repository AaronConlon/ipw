import React from 'react'
import { toast } from 'sonner'
import { trpc } from '../../utils/trpc'

interface Group {
  key: string
  name: string
  count: number
}

interface GroupsSidebarProps {
  groups: Group[]
  activeGroup: string
  onGroupSelect: (groupKey: string) => void
  onCreateGroup: () => void
  refetchGroups: () => void
}

export default function GroupsSidebar({
  groups,
  activeGroup,
  onGroupSelect,
  onCreateGroup,
  refetchGroups
}: GroupsSidebarProps) {
  // 删除群组
  const deleteGroupMutation = trpc.passwords.deleteGroup.useMutation({
    onSuccess: (data) => {
      refetchGroups()
      // 重置到第一个群组
      if (groups.length > 1) {
        const remainingGroups = groups.filter(g => g.key !== activeGroup)
        if (remainingGroups.length > 0) {
          onGroupSelect(remainingGroups[0].key)
        }
      }
      toast.success(`删除群组成功，删除了 ${data.deletedCount} 个密码条目`)
    },
    onError: (error) => {
      toast.error(error.message || '删除群组失败')
    }
  })

  const handleDeleteGroup = (groupName: string) => {
    if (groupName === 'all') return
    if (confirm(`确定要删除群组 "${groupName}" 吗？这将删除该群组下的所有密码条目。`)) {
      deleteGroupMutation.mutate({ groupName })
    }
  }

  return (
    <aside className="w-64 border-r border-gray-200 bg-white">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Groups</h2>
          <button 
            onClick={onCreateGroup}
            className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
            title="创建新群组"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          </button>
        </div>
        <nav className="space-y-1">
          {groups.map((group) => (
            <div
              key={group.key}
              className={`flex items-center rounded-lg transition-colors ${
                activeGroup === group.key 
                  ? 'bg-blue-100' 
                  : 'hover:bg-gray-100'
              }`}
            >
              <button
                onClick={() => onGroupSelect(group.key)}
                className={`flex-1 flex items-center justify-between px-3 py-2 text-sm transition-colors ${
                  activeGroup === group.key 
                    ? 'text-blue-700' 
                    : 'text-gray-700 hover:text-gray-900'
                }`}
              >
                <span className={activeGroup === group.key ? 'text-blue-700 font-medium' : 'text-gray-700'}>
                  {group.name}
                </span>
                <span className={`text-xs ${activeGroup === group.key ? 'text-blue-500' : 'text-gray-400'}`}>
                  {group.count}
                </span>
              </button>
              {group.key !== 'all' && (
                <button
                  onClick={() => handleDeleteGroup(group.key)}
                  className="p-1 mr-2 text-gray-400 hover:text-red-600 transition-colors"
                  title="删除群组"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
            </div>
          ))}
        </nav>
      </div>
    </aside>
  )
}