import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { AuthService, User } from '../utils/auth'
import { CryptoService } from '../utils/crypto'
import { useNavigate } from '@tanstack/react-router'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLocked: boolean
  lastActivity: number
  lockTimeout: number // 自动锁定时间（分钟）
  login: (user: User, token: string) => void
  logout: () => void
  lock: () => void
  unlock: (lockPassword: string) => boolean
  updateUser: (user: User) => void
  updateActivity: () => void
  setLockTimeout: (minutes: number) => void
  setLockPassword: (password: string) => void
  hasLockPassword: () => boolean
}

export const useAuthStore = create<AuthState>()(persist(
  (set, get) => ({
    user: AuthService.getUser(),
    isAuthenticated: AuthService.isAuthenticated(),
    isLocked: false,
    lastActivity: Date.now(),
    lockTimeout: 15, // 默认15分钟
    
    login: (user: User, token: string) => {
      AuthService.setToken(token)
      AuthService.setUser(user)
      // 每次登录时清空锁定密码，强制用户重新设置
      localStorage.removeItem('lock-password')
      set({ 
        user, 
        isAuthenticated: true, 
        isLocked: false,
        lastActivity: Date.now()
      })
    },
    
    logout: () => {
      const user = get().user
      if (user) {
        // 清除当前用户的锁定密码
        localStorage.removeItem(`lock-password-${user.email}`)
      }
      
      AuthService.logout()
      // 清除锁定前页面URL和旧版锁定密码
      sessionStorage.removeItem('locked-url')
      localStorage.removeItem('lock-password')
      
      set({ 
        user: null, 
        isAuthenticated: false, 
        isLocked: false,
        lastActivity: Date.now()
      })
    },
    
    lock: () => {
      // 保存当前页面URL
      const currentUrl = window.location.pathname + window.location.search
      sessionStorage.setItem('locked-url', currentUrl)
      
      // 只移除加密密钥，保留用户信息和token
      AuthService.removeCryptoKeys()
      set({ isLocked: true })
    },
    
    unlock: (lockPassword: string) => {
      const user = get().user
      if (!user) return false
      
      const storedPassword = localStorage.getItem(`lock-password-${user.email}`)
      if (storedPassword && storedPassword === lockPassword) {
        set({ 
          isLocked: false,
          lastActivity: Date.now()
        })
        return true
      }
      return false
    },
    
    updateUser: (user: User) => {
      AuthService.setUser(user)
      set({ user })
    },
    
    updateActivity: () => {
      set({ lastActivity: Date.now() })
    },
    
    setLockTimeout: (minutes: number) => {
      set({ lockTimeout: minutes })
    },

    setLockPassword: (password: string) => {
      localStorage.setItem('lock-password', password)
    },

    hasLockPassword: () => {
      return !!localStorage.getItem('lock-password')
    }
  }),
  {
    name: 'auth-storage',
    partialize: (state) => ({
      lockTimeout: state.lockTimeout
    })
  }
))

export function useAuth() {
  const store = useAuthStore()
  
  // 检查是否需要自动锁定
  const checkAutoLock = () => {
    const { isAuthenticated, isLocked, lastActivity, lockTimeout } = store
    if (isAuthenticated && !isLocked && AuthService.hasCryptoKeys()) {
      const now = Date.now()
      const timeSinceLastActivity = now - lastActivity
      const lockTimeoutMs = lockTimeout * 60 * 1000 // 转换为毫秒
      
      if (timeSinceLastActivity > lockTimeoutMs) {
        store.lock()
        return true
      }
    }
    return false
  }
  
  return {
    ...store,
    checkAutoLock
  }
}