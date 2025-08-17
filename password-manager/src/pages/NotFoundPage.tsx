import React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { AuthService } from '../utils/auth'

export default function NotFoundPage() {
  const navigate = useNavigate()
  const isAuthenticated = AuthService.isAuthenticated()

  const handleGoHome = () => {
    if (isAuthenticated) {
      navigate({ to: '/dashboard' })
    } else {
      navigate({ to: '/' })
    }
  }

  const handleGoBack = () => {
    window.history.back()
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-8xl font-bold text-gray-900 mb-4">404</h1>
        <p className="text-gray-600 mb-6">抱歉，您访问的页面不存在</p>
        
        <div className="flex items-center justify-center space-x-3">
          <button
            onClick={handleGoHome}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            {isAuthenticated ? '返回控制台' : '返回首页'}
          </button>
          <button
            onClick={handleGoBack}
            className="px-4 py-2 bg-white text-gray-700 text-sm font-medium rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            返回上一页
          </button>
        </div>
      </div>
    </div>
  )
}