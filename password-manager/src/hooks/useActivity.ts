import { useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { message } from 'antd'
import { useAuth } from './useAuth'

export function useActivityDetection() {
  const { updateActivity, checkAutoLock, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!isAuthenticated) return

    const handleActivity = () => {
      updateActivity()
    }

    // 监听用户活动事件
    const events = [
      'mousedown',
      'mousemove', 
      'keypress',
      'scroll',
      'touchstart',
      'click',
      'keydown'
    ]

    // 添加事件监听器
    events.forEach(event => {
      document.addEventListener(event, handleActivity, true)
    })

    // 设置定期检查自动锁定的定时器
    const checkInterval = setInterval(() => {
      if (checkAutoLock()) {
        message.info('由于长时间无操作，已自动锁定')
        navigate({ to: '/unlock' })
      }
    }, 30000) // 每30秒检查一次

    // 清理函数
    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleActivity, true)
      })
      clearInterval(checkInterval)
    }
  }, [isAuthenticated, updateActivity, checkAutoLock, navigate])
}