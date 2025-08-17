import jwt from '@tsndr/cloudflare-worker-jwt'

const JWT_SECRET = 'your-super-secret-jwt-key' // In production, use environment variable

export interface JWTPayload {
  userId: string
  email: string
  role: 'user' | 'admin'
}

export async function signToken(payload: JWTPayload): Promise<string> {
  return await jwt.sign(
    {
      ...payload,
      exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60) // 7 days
    },
    JWT_SECRET,
    { algorithm: 'HS256' }
  )
}

export async function verifyToken(token: string): Promise<JWTPayload> {
  const isValid = await jwt.verify(token, JWT_SECRET, { algorithm: 'HS256' })
  
  if (!isValid) {
    throw new Error('Invalid token')
  }

  const decoded = jwt.decode(token)
  if (!decoded || !decoded.payload) {
    throw new Error('Invalid token payload')
  }

  const payload = decoded.payload as JWTPayload & { exp?: number }
  
  // Check expiration
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
    throw new Error('Token has expired')
  }

  return {
    userId: payload.userId,
    email: payload.email,
    role: payload.role
  }
}

export function extractTokenFromHeader(authorization?: string): string | null {
  if (!authorization || !authorization.startsWith('Bearer ')) {
    return null
  }
  return authorization.slice(7)
}