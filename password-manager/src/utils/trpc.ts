import { createTRPCReact } from '@trpc/react-query'
import { httpBatchLink } from '@trpc/client'
import type { AppRouter } from '../types/api'

export const trpc = createTRPCReact<AppRouter>()

// Get API URL based on environment
const getApiUrl = () => {
  if (typeof window !== 'undefined') {
    // Client side
    return 'http://localhost:8787/trpc'
  }
  // Server side (if using SSR)
  return 'http://localhost:8787/trpc'
}

export const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: getApiUrl(),
      headers: () => {
        const token = sessionStorage.getItem('auth-token')
        console.log('tRPC headers - token exists:', !!token)
        if (token) {
          console.log('tRPC headers - token preview:', token.substring(0, 20) + '...')
        }
        return token ? { Authorization: `Bearer ${token}` } : {}
      },
      fetch: (url, options) => {
        return fetch(url, {
          ...options,
          credentials: 'include',
        })
      }
    })
  ]
})