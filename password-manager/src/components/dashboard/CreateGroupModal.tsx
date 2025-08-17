import React from 'react'

interface CreateGroupModalProps {
  isOpen: boolean
  newGroupName: string
  onClose: () => void
  onGroupNameChange: (name: string) => void
  onCreateGroup: () => void
  isCreating: boolean
}

export default function CreateGroupModal({
  isOpen,
  newGroupName,
  onClose,
  onGroupNameChange,
  onCreateGroup,
  isCreating
}: CreateGroupModalProps) {
  if (!isOpen) return null

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      onCreateGroup()
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  return (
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
            onChange={(e) => onGroupNameChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            placeholder="群组名称"
            autoFocus
            onKeyDown={handleKeyDown}
          />
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            取消
          </button>
          <button
            onClick={onCreateGroup}
            disabled={!newGroupName.trim() || isCreating}
            className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            {isCreating ? '创建中...' : '创建'}
          </button>
        </div>
      </div>
    </div>
  )
}