import CryptoJS from 'crypto-js'

/**
 * 客户端加密工具，参考 Bitwarden 的加密机制
 * 1. 使用用户主密码通过 PBKDF2 生成加密密钥
 * 2. 使用 AES-256-GCM 加密数据
 * 3. 只有加密后的密文传输到服务器
 */

export interface CryptoKeys {
  masterKey: CryptoJS.lib.WordArray
  encryptionKey: CryptoJS.lib.WordArray
  macKey: CryptoJS.lib.WordArray
}

export interface EncryptedData {
  encryptedString: string
  iv: string
  mac: string
}

export interface LockPasswordData {
  encryptedKeys: EncryptedData
  email: string
  timestamp: number
}

export class CryptoService {
  private static readonly PBKDF2_ITERATIONS = 100000 // 与 Bitwarden 类似的迭代次数
  private static readonly LOCK_PBKDF2_ITERATIONS = 10000 // 锁定密码使用较少迭代，快速解锁
  private static readonly KEY_SIZE = 256 / 32 // 256 bits
  private static readonly IV_SIZE = 128 / 8 // 128 bits
  private static readonly LOCK_PASSWORD_STORAGE_KEY = 'ipw-lock-password'

  /**
   * 从主密码和邮箱生成加密密钥
   * 使用 PBKDF2 密钥衍生函数
   */
  static async deriveKeys(masterPassword: string, email: string): Promise<CryptoKeys> {
    // 使用邮箱作为盐值，确保每个用户的密钥都不同
    const salt = CryptoJS.enc.Utf8.parse(email.toLowerCase())
    
    // 生成主密钥（512位）
    const masterKey = CryptoJS.PBKDF2(masterPassword, salt, {
      keySize: this.KEY_SIZE * 2, // 512 bits
      iterations: this.PBKDF2_ITERATIONS,
      hasher: CryptoJS.algo.SHA256
    })
    
    // 从主密钥衍生出加密密钥和MAC密钥
    const encryptionKey = CryptoJS.lib.WordArray.create(
      masterKey.words.slice(0, this.KEY_SIZE)
    )
    
    const macKey = CryptoJS.lib.WordArray.create(
      masterKey.words.slice(this.KEY_SIZE, this.KEY_SIZE * 2)
    )
    
    return {
      masterKey,
      encryptionKey,
      macKey
    }
  }

  /**
   * 生成登录哈希，用于服务器验证
   * 类似 Bitwarden 的双重哈希机制
   */
  static async generatePasswordHash(masterPassword: string, email: string): Promise<string> {
    const keys = await this.deriveKeys(masterPassword, email)
    
    // 对主密钥再次进行哈希，用作登录验证
    const loginHash = CryptoJS.PBKDF2(
      keys.masterKey,
      CryptoJS.enc.Utf8.parse(masterPassword),
      {
        keySize: this.KEY_SIZE,
        iterations: 1, // 只进行一次迭代，因为主密钥已经很强
        hasher: CryptoJS.algo.SHA256
      }
    )
    
    return CryptoJS.enc.Base64.stringify(loginHash)
  }

  /**
   * 从锁定密码派生加密密钥用于保护主密钥
   */
  static async deriveLockKeys(lockPassword: string, email: string): Promise<CryptoKeys> {
    const salt = CryptoJS.enc.Utf8.parse('lock-' + email.toLowerCase())
    
    const masterKey = CryptoJS.PBKDF2(lockPassword, salt, {
      keySize: this.KEY_SIZE * 2,
      iterations: this.LOCK_PBKDF2_ITERATIONS, // 较少迭代，快速解锁
      hasher: CryptoJS.algo.SHA256
    })
    
    const encryptionKey = CryptoJS.lib.WordArray.create(
      masterKey.words.slice(0, this.KEY_SIZE)
    )
    
    const macKey = CryptoJS.lib.WordArray.create(
      masterKey.words.slice(this.KEY_SIZE, this.KEY_SIZE * 2)
    )
    
    return {
      masterKey,
      encryptionKey,
      macKey
    }
  }

  /**
   * 使用锁定密码加密主密钥派生的密钥
   */
  static async encryptKeysWithLockPassword(
    masterKeys: CryptoKeys, 
    lockPassword: string, 
    email: string
  ): Promise<LockPasswordData> {
    const lockKeys = await this.deriveLockKeys(lockPassword, email)
    
    // 将主密钥序列化并加密
    const keysJson = JSON.stringify({
      masterKey: CryptoJS.enc.Base64.stringify(masterKeys.masterKey),
      encryptionKey: CryptoJS.enc.Base64.stringify(masterKeys.encryptionKey),
      macKey: CryptoJS.enc.Base64.stringify(masterKeys.macKey)
    })
    
    const encryptedKeys = await this.encrypt(keysJson, lockKeys.encryptionKey, lockKeys.macKey)
    
    return {
      encryptedKeys,
      email,
      timestamp: Date.now()
    }
  }

  /**
   * 使用锁定密码解密主密钥
   */
  static async decryptKeysWithLockPassword(
    lockPasswordData: LockPasswordData,
    lockPassword: string
  ): Promise<CryptoKeys> {
    const lockKeys = await this.deriveLockKeys(lockPassword, lockPasswordData.email)
    
    const keysJson = await this.decrypt(
      lockPasswordData.encryptedKeys, 
      lockKeys.encryptionKey, 
      lockKeys.macKey
    )
    
    const parsedKeys = JSON.parse(keysJson)
    
    return {
      masterKey: CryptoJS.enc.Base64.parse(parsedKeys.masterKey),
      encryptionKey: CryptoJS.enc.Base64.parse(parsedKeys.encryptionKey),
      macKey: CryptoJS.enc.Base64.parse(parsedKeys.macKey)
    }
  }

  /**
   * 保存锁定密码数据到本地存储
   */
  static saveLockPasswordData(lockPasswordData: LockPasswordData): void {
    const storageKey = `${this.LOCK_PASSWORD_STORAGE_KEY}-${lockPasswordData.email}`
    localStorage.setItem(storageKey, JSON.stringify(lockPasswordData))
  }

  /**
   * 从本地存储获取锁定密码数据
   */
  static getLockPasswordData(email: string): LockPasswordData | null {
    const storageKey = `${this.LOCK_PASSWORD_STORAGE_KEY}-${email}`
    const stored = localStorage.getItem(storageKey)
    
    if (!stored) return null
    
    try {
      return JSON.parse(stored)
    } catch {
      return null
    }
  }

  /**
   * 清除锁定密码数据
   */
  static clearLockPasswordData(email: string): void {
    const storageKey = `${this.LOCK_PASSWORD_STORAGE_KEY}-${email}`
    localStorage.removeItem(storageKey)
  }

  /**
   * 检查是否存在锁定密码数据
   */
  static hasLockPasswordData(email: string): boolean {
    return this.getLockPasswordData(email) !== null
  }

  /**
   * 使用 AES-256-CBC 加密数据
   */
  static async encrypt(plaintext: string, encryptionKey: CryptoJS.lib.WordArray, macKey: CryptoJS.lib.WordArray): Promise<EncryptedData> {
    // 生成随机 IV
    const iv = CryptoJS.lib.WordArray.random(this.IV_SIZE)
    
    // 使用 AES-256-CBC 加密
    const encrypted = CryptoJS.AES.encrypt(plaintext, encryptionKey, {
      iv: iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7
    })
    
    const encryptedString = encrypted.ciphertext.toString(CryptoJS.enc.Base64)
    const ivString = iv.toString(CryptoJS.enc.Base64)
    
    // 生成 MAC 用于完整性验证
    const macData = CryptoJS.enc.Base64.parse(ivString + encryptedString)
    const mac = CryptoJS.HmacSHA256(macData, macKey).toString(CryptoJS.enc.Base64)
    
    return {
      encryptedString,
      iv: ivString,
      mac
    }
  }

  /**
   * 解密数据
   */
  static async decrypt(encryptedData: EncryptedData, encryptionKey: CryptoJS.lib.WordArray, macKey: CryptoJS.lib.WordArray): Promise<string> {
    // 验证 MAC
    const macData = CryptoJS.enc.Base64.parse(encryptedData.iv + encryptedData.encryptedString)
    const computedMac = CryptoJS.HmacSHA256(macData, macKey).toString(CryptoJS.enc.Base64)
    
    if (computedMac !== encryptedData.mac) {
      throw new Error('MAC 验证失败，数据可能已被篡改')
    }
    
    // 解密数据
    const iv = CryptoJS.enc.Base64.parse(encryptedData.iv)
    const encrypted = CryptoJS.enc.Base64.parse(encryptedData.encryptedString)
    
    const decrypted = CryptoJS.AES.decrypt(
      { ciphertext: encrypted } as any,
      encryptionKey,
      {
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
      }
    )
    
    return decrypted.toString(CryptoJS.enc.Utf8)
  }

  /**
   * 加密密码条目的敏感字段
   */
  static async encryptPasswordEntry(
    entry: {
      title: string
      username?: string
      password: string
      url?: string
      notes?: string
    },
    keys: CryptoKeys
  ): Promise<{
    title: EncryptedData
    username?: EncryptedData
    password: EncryptedData
    url?: EncryptedData
    notes?: EncryptedData
  }> {
    const result: any = {}
    
    // 加密所有字段
    result.title = await this.encrypt(entry.title, keys.encryptionKey, keys.macKey)
    result.password = await this.encrypt(entry.password, keys.encryptionKey, keys.macKey)
    
    if (entry.username) {
      result.username = await this.encrypt(entry.username, keys.encryptionKey, keys.macKey)
    }
    
    if (entry.url) {
      result.url = await this.encrypt(entry.url, keys.encryptionKey, keys.macKey)
    }
    
    if (entry.notes) {
      result.notes = await this.encrypt(entry.notes, keys.encryptionKey, keys.macKey)
    }
    
    return result
  }

  /**
   * 解密密码条目
   */
  static async decryptPasswordEntry(
    encryptedEntry: {
      title: EncryptedData
      username?: EncryptedData
      password: EncryptedData
      url?: EncryptedData
      notes?: EncryptedData
    },
    keys: CryptoKeys
  ): Promise<{
    title: string
    username?: string
    password: string
    url?: string
    notes?: string
  }> {
    const result: any = {}
    
    // 解密所有字段
    result.title = await this.decrypt(encryptedEntry.title, keys.encryptionKey, keys.macKey)
    result.password = await this.decrypt(encryptedEntry.password, keys.encryptionKey, keys.macKey)
    
    if (encryptedEntry.username) {
      result.username = await this.decrypt(encryptedEntry.username, keys.encryptionKey, keys.macKey)
    }
    
    if (encryptedEntry.url) {
      result.url = await this.decrypt(encryptedEntry.url, keys.encryptionKey, keys.macKey)
    }
    
    if (encryptedEntry.notes) {
      result.notes = await this.decrypt(encryptedEntry.notes, keys.encryptionKey, keys.macKey)
    }
    
    return result
  }

  /**
   * 生成随机密码
   */
  static generatePassword(length: number = 16, includeSymbols: boolean = true): string {
    const lowercase = 'abcdefghijklmnopqrstuvwxyz'
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    const numbers = '0123456789'
    const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?'
    
    let charset = lowercase + uppercase + numbers
    if (includeSymbols) {
      charset += symbols
    }
    
    let password = ''
    for (let i = 0; i < length; i++) {
      const randomIndex = Math.floor(Math.random() * charset.length)
      password += charset[randomIndex]
    }
    
    return password
  }
}