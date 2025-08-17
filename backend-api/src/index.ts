import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { fetchRequestHandler } from '@trpc/server/adapters/fetch'
import { router } from './trpc'
import { createContext } from './trpc'
import { authRouter } from './routers/auth'
import { passwordsRouter } from './routers/passwords'
import { otpRouter } from './routers/otp'
import { totpRouter } from './routers/totp'

type Bindings = {
  DB: D1Database
}

// Create main tRPC router
const appRouter = router({
  auth: authRouter,
  passwords: passwordsRouter,
  otp: otpRouter,
  totp: totpRouter
})

export type AppRouter = typeof appRouter

const app = new Hono<{ Bindings: Bindings }>()

app.use('*', cors({
  origin: ['http://localhost:4200', 'http://localhost:3000'],
  credentials: true,
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization']
}))

app.get('/', (c) => {
  return c.json({ message: 'IPW Backend API' })
})

app.get('/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Debug endpoint removed for security

// tRPC handler
app.all('/trpc/*', async (c) => {
  return fetchRequestHandler({
    endpoint: '/trpc',
    req: c.req.raw,
    router: appRouter,
    createContext: (opts) => createContext({ ...opts, env: c.env })
  })
})

export default app