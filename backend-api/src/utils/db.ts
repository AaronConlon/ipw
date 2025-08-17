import { D1Database } from '@cloudflare/workers-types'
import { User, PasswordEntry } from '../schema'

export class DatabaseService {
  constructor(private db: D1Database) {}

  // User operations
  async getUserByEmail(email: string): Promise<User | null> {
    const result = await this.db.prepare(
      'SELECT id, email, created_at, updated_at, password_changed_at, reset_email_sent_at, totp_secret, totp_enabled, totp_backup_codes FROM users WHERE LOWER(email) = LOWER(?)'
    ).bind(email).first()
    
    return result ? result as User : null
  }

  async getUserByEmailWithPassword(email: string): Promise<(User & { password_hash: string }) | null> {
    console.log('Database query for email:', email)
    const result = await this.db.prepare(
      'SELECT * FROM users WHERE LOWER(email) = LOWER(?)'
    ).bind(email).first()
    
    console.log('Database result:', result ? 'Found' : 'Not found')
    return result ? result as User & { password_hash: string } : null
  }

  async createUser(email: string, passwordHash: string): Promise<User> {
    const result = await this.db.prepare(
      'INSERT INTO users (id, email, password_hash, password_changed_at) VALUES (?, ?, ?, ?) RETURNING id, email, created_at, updated_at, password_changed_at, reset_email_sent_at, totp_secret, totp_enabled, totp_backup_codes'
    ).bind(
      crypto.randomUUID(),
      email,
      passwordHash,
      new Date().toISOString()
    ).first()
    
    if (!result) {
      throw new Error('Failed to create user')
    }
    
    return result as User
  }

  // Password entry operations
  async getPasswordEntriesByUserId(userId: string): Promise<PasswordEntry[]> {
    const result = await this.db.prepare(
      'SELECT * FROM password_entries WHERE user_id = ? ORDER BY created_at DESC'
    ).bind(userId).all()
    
    return result.results as PasswordEntry[]
  }

  // 移除管理员相关方法
  // async getAllPasswordEntries(): Promise<PasswordEntry[]> {
  //   const result = await this.db.prepare(
  //     'SELECT * FROM password_entries ORDER BY created_at DESC'
  //   ).all()
  //   
  //   return result.results as PasswordEntry[]
  // }

  async searchPasswordEntries(query: string, userId: string): Promise<PasswordEntry[]> {
    const searchTerm = `%${query}%`
    
    const result = await this.db.prepare(
      'SELECT * FROM password_entries WHERE user_id = ? AND (title LIKE ? OR username LIKE ? OR url LIKE ?) ORDER BY created_at DESC'
    ).bind(userId, searchTerm, searchTerm, searchTerm).all()
    
    return result.results as PasswordEntry[]
  }

  async createPasswordEntry(data: {
    user_id: string
    group_name?: string
    title: string // JSON 字符串形式的加密数据
    url?: string // JSON 字符串形式的加密数据
    username?: string // JSON 字符串形式的加密数据
    password: string // JSON 字符串形式的加密数据
    notes?: string // JSON 字符串形式的加密数据
    otpauth?: string // JSON 字符串形式的加密数据
  }): Promise<PasswordEntry> {
    const result = await this.db.prepare(
      'INSERT INTO password_entries (id, user_id, group_name, title, url, username, password, notes, otpauth) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *'
    ).bind(
      crypto.randomUUID(),
      data.user_id,
      data.group_name || 'Default',
      data.title,
      data.url || null,
      data.username || null,
      data.password,
      data.notes || null,
      data.otpauth || null
    ).first()
    
    if (!result) {
      throw new Error('Failed to create password entry')
    }
    
    return result as PasswordEntry
  }

  async updatePasswordEntry(id: string, userId: string, data: {
    group_name?: string
    title?: string // JSON 字符串形式的加密数据
    username?: string // JSON 字符串形式的加密数据
    password?: string // JSON 字符串形式的加密数据
    url?: string // JSON 字符串形式的加密数据
    notes?: string // JSON 字符串形式的加密数据
    otpauth?: string // JSON 字符串形式的加密数据
  }): Promise<PasswordEntry> {
    const fields = []
    const values = []
    
    if (data.group_name !== undefined) {
      fields.push('group_name = ?')
      values.push(data.group_name)
    }
    if (data.title !== undefined) {
      fields.push('title = ?')
      values.push(data.title)
    }
    if (data.username !== undefined) {
      fields.push('username = ?')
      values.push(data.username || null)
    }
    if (data.password !== undefined) {
      fields.push('password = ?')
      values.push(data.password)
    }
    if (data.url !== undefined) {
      fields.push('url = ?')
      values.push(data.url || null)
    }
    if (data.notes !== undefined) {
      fields.push('notes = ?')
      values.push(data.notes || null)
    }
    if (data.otpauth !== undefined) {
      fields.push('otpauth = ?')
      values.push(data.otpauth || null)
    }
    
    fields.push('updated_at = CURRENT_TIMESTAMP')
    values.push(id, userId)
    
    const result = await this.db.prepare(
      `UPDATE password_entries SET ${fields.join(', ')} WHERE id = ? AND user_id = ? RETURNING *`
    ).bind(...values).first()
    
    if (!result) {
      throw new Error('Password entry not found or not owned by user')
    }
    
    return result as PasswordEntry
  }

  async deletePasswordEntry(id: string, userId: string): Promise<boolean> {
    const result = await this.db.prepare(
      'DELETE FROM password_entries WHERE id = ? AND user_id = ?'
    ).bind(id, userId).run()
    
    return result.changes > 0
  }

  async getPasswordEntryById(id: string, userId: string): Promise<PasswordEntry | null> {
    const result = await this.db.prepare(
      'SELECT * FROM password_entries WHERE id = ? AND user_id = ?'
    ).bind(id, userId).first()
    
    return result ? result as PasswordEntry : null
  }

  // OTP operations
  async createOTP(email: string, otp: string, purpose: 'login' | 'reset_password', expiresIn: number = 300): Promise<string> {
    const id = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString()
    
    await this.db.prepare(
      'INSERT INTO otps (id, email, otp_code, purpose, expires_at) VALUES (?, ?, ?, ?, ?)'
    ).bind(id, email, otp, purpose, expiresAt).run()
    
    return id
  }

  async verifyOTP(email: string, otp: string, purpose: 'login' | 'reset_password'): Promise<boolean> {
    const result = await this.db.prepare(
      'SELECT id FROM otps WHERE email = ? AND otp_code = ? AND purpose = ? AND expires_at > ? AND used_at IS NULL'
    ).bind(email, otp, purpose, new Date().toISOString()).first()
    
    if (result) {
      // 标记OTP为已使用
      await this.db.prepare(
        'UPDATE otps SET used_at = ? WHERE id = ?'
      ).bind(new Date().toISOString(), result.id).run()
      
      return true
    }
    
    return false
  }

  async cleanupExpiredOTPs(): Promise<void> {
    await this.db.prepare(
      'DELETE FROM otps WHERE expires_at < ?'
    ).bind(new Date().toISOString()).run()
  }

  // 更新用户重置邮件发送时间
  async updateResetEmailSentAt(email: string): Promise<void> {
    await this.db.prepare(
      'UPDATE users SET reset_email_sent_at = ? WHERE email = ?'
    ).bind(new Date().toISOString(), email).run()
  }

  // 更新用户密码更改时间
  async updatePasswordChangedAt(email: string, newPasswordHash: string): Promise<void> {
    await this.db.prepare(
      'UPDATE users SET password_hash = ?, password_changed_at = ? WHERE email = ?'
    ).bind(newPasswordHash, new Date().toISOString(), email).run()
  }

  // 检查重复请求限制（每分钟最多1次）
  async canSendResetEmail(email: string): Promise<boolean> {
    const result = await this.db.prepare(
      'SELECT reset_email_sent_at FROM users WHERE email = ?'
    ).bind(email).first()
    
    if (!result || !result.reset_email_sent_at) {
      return true
    }
    
    const lastSent = new Date(result.reset_email_sent_at)
    const now = new Date()
    const diffMinutes = (now.getTime() - lastSent.getTime()) / (1000 * 60)
    
    return diffMinutes >= 1 // 每分钟最多发送一次
  }

  // TOTP operations
  async setupTOTP(email: string, secret: string): Promise<void> {
    await this.db.prepare(
      'UPDATE users SET totp_secret = ?, totp_enabled = 0 WHERE email = ?'
    ).bind(secret, email).run()
  }

  async enableTOTP(email: string, backupCodes: string[]): Promise<void> {
    await this.db.prepare(
      'UPDATE users SET totp_enabled = 1, totp_backup_codes = ? WHERE email = ?'
    ).bind(JSON.stringify(backupCodes), email).run()
  }

  async disableTOTP(email: string): Promise<void> {
    await this.db.prepare(
      'UPDATE users SET totp_secret = NULL, totp_enabled = 0, totp_backup_codes = NULL WHERE email = ?'
    ).bind(email).run()
  }

  async getTOTPSecret(email: string): Promise<string | null> {
    const result = await this.db.prepare(
      'SELECT totp_secret FROM users WHERE email = ?'
    ).bind(email).first()
    
    return result?.totp_secret || null
  }

  async isTOTPEnabled(email: string): Promise<boolean> {
    const result = await this.db.prepare(
      'SELECT totp_enabled FROM users WHERE email = ?'
    ).bind(email).first()
    
    return result?.totp_enabled === 1
  }

  async verifyBackupCode(email: string, code: string): Promise<boolean> {
    const result = await this.db.prepare(
      'SELECT totp_backup_codes FROM users WHERE email = ?'
    ).bind(email).first()
    
    if (!result?.totp_backup_codes) return false
    
    try {
      const backupCodes: string[] = JSON.parse(result.totp_backup_codes)
      const codeIndex = backupCodes.indexOf(code)
      
      if (codeIndex !== -1) {
        // 移除已使用的备用码
        backupCodes.splice(codeIndex, 1)
        await this.db.prepare(
          'UPDATE users SET totp_backup_codes = ? WHERE email = ?'
        ).bind(JSON.stringify(backupCodes), email).run()
        
        return true
      }
    } catch {
      return false
    }
    
    return false
  }

  // Password Groups operations
  async getPasswordGroupsByUserId(userId: string): Promise<Array<{group_name: string, count: number}>> {
    const result = await this.db.prepare(
      'SELECT group_name, COUNT(*) as count FROM password_entries WHERE user_id = ? GROUP BY group_name ORDER BY group_name'
    ).bind(userId).all()
    
    return result.results as Array<{group_name: string, count: number}>
  }

  async getPasswordEntriesByGroup(userId: string, groupName: string): Promise<PasswordEntry[]> {
    const result = await this.db.prepare(
      'SELECT * FROM password_entries WHERE user_id = ? AND group_name = ? ORDER BY created_at DESC'
    ).bind(userId, groupName).all()
    
    return result.results as PasswordEntry[]
  }

  async renamePasswordGroup(userId: string, oldName: string, newName: string): Promise<number> {
    const result = await this.db.prepare(
      'UPDATE password_entries SET group_name = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND group_name = ?'
    ).bind(newName, userId, oldName).run()
    
    return result.changes
  }

  async deletePasswordGroup(userId: string, groupName: string): Promise<number> {
    const result = await this.db.prepare(
      'DELETE FROM password_entries WHERE user_id = ? AND group_name = ?'
    ).bind(userId, groupName).run()
    
    return result.changes
  }
}