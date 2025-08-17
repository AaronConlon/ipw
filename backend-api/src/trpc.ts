import { initTRPC, TRPCError } from '@trpc/server'
import { FetchCreateContextFnOptions } from '@trpc/server/adapters/fetch'
import { DatabaseService } from './utils/db'
import { extractTokenFromHeader, verifyToken, JWTPayload } from './utils/jwt'

export interface Context {
  db: DatabaseService
  user?: JWTPayload
}

export async function createContext(
  opts: FetchCreateContextFnOptions & { env: { DB: D1Database } }
): Promise<Context> {
  const db = new DatabaseService(opts.env.DB)
  
  // Extract and verify JWT token
  const token = extractTokenFromHeader(opts.req.headers.get('Authorization') || undefined)
  let user: JWTPayload | undefined
  
  if (token) {
    try {
      user = await verifyToken(token)
    } catch (error) {
      // Token is invalid, but we don't throw error here
      // Let individual procedures decide if auth is required
    }
  }
  
  return { db, user }
}

const t = initTRPC.context<Context>().create()

export const router = t.router
export const publicProcedure = t.procedure

// Protected procedure that requires authentication
export const protectedProcedure = t.procedure.use(async (opts) => {
  const { ctx } = opts
  
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'You must be logged in to access this resource'
    })
  }
  
  return opts.next({
    ctx: {
      ...ctx,
      user: ctx.user
    }
  })
})

// Admin procedure that requires admin role
export const adminProcedure = protectedProcedure.use(async (opts) => {
  const { ctx } = opts
  
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Admin access required'
    })
  }
  
  return opts.next({
    ctx
  })
})