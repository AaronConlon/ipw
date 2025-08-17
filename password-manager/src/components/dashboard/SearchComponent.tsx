import React from 'react'
import { Input } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { useSearch, useNavigate } from '@tanstack/react-router'

const { Search } = Input

export default function SearchComponent() {
  const navigate = useNavigate()
  const searchParams = useSearch({ from: '/dashboard' })
  const { search = '' } = searchParams

  return (
    <div className="mt-4">
      <Search
        placeholder="搜索密码..."
        allowClear
        size="large"
        className="max-w-md"
        prefix={<SearchOutlined />}
        value={search}
        onChange={(e) => {
          navigate({ 
            to: '/dashboard', 
            search: { ...searchParams, search: e.target.value, page: 1 } 
          })
        }}
        onSearch={(value) => {
          navigate({ 
            to: '/dashboard', 
            search: { ...searchParams, search: value, page: 1 } 
          })
        }}
      />
    </div>
  )
}