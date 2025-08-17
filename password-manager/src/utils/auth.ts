import { z } from 'zod';
import {
  CryptoService,
  type CryptoKeys,
  type LockPasswordData,
} from './crypto';

export const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  created_at: z.string(),
  updated_at: z.string(),
  password_changed_at: z.string().nullable().optional(),
  reset_email_sent_at: z.string().nullable().optional(),
  totp_secret: z.string().nullable().optional(),
  totp_enabled: z.number().nullable().optional(),
  totp_backup_codes: z.string().nullable().optional(),
});

export type User = z.infer<typeof UserSchema>;

export class AuthService {
  private static TOKEN_KEY = 'auth-token';
  private static USER_KEY = 'auth-user';
  private static CRYPTO_KEYS_KEY = 'crypto-keys';

  static setToken(token: string): void {
    sessionStorage.setItem(this.TOKEN_KEY, token);
  }

  static getToken(): string | null {
    return sessionStorage.getItem(this.TOKEN_KEY);
  }

  static removeToken(): void {
    sessionStorage.removeItem(this.TOKEN_KEY);
  }

  static setUser(user: User): void {
    sessionStorage.setItem(this.USER_KEY, JSON.stringify(user));
  }

  static getUser(): User | null {
    const userJson = sessionStorage.getItem(this.USER_KEY);
    if (!userJson) return null;

    try {
      const user = JSON.parse(userJson);
      return UserSchema.parse(user);
    } catch {
      return null;
    }
  }

  static removeUser(): void {
    sessionStorage.removeItem(this.USER_KEY);
  }

  // 加密密钥管理 - 只在内存中存储，页面刷新后需要重新输入主密码
  private static cryptoKeys: CryptoKeys | null = null;

  static setCryptoKeys(keys: CryptoKeys): void {
    this.cryptoKeys = keys;
    // 可选：将加密后的密钥存储在 sessionStorage 中（需要额外的保护）
    // 这里为了安全，我们只在内存中存储
  }

  static getCryptoKeys(): CryptoKeys | null {
    return this.cryptoKeys;
  }

  static removeCryptoKeys(): void {
    this.cryptoKeys = null;
    sessionStorage.removeItem(this.CRYPTO_KEYS_KEY);
  }

  static hasCryptoKeys(): boolean {
    return !!this.cryptoKeys;
  }

  /**
   * 完整的登录流程，包括密钥派生和锁定密码设置
   */
  static async loginWithMasterPassword(
    email: string,
    masterPassword: string,
    lockPassword?: string
  ): Promise<{
    user: User;
    token: string;
    keys: CryptoKeys;
    needsLockPassword: boolean;
  }> {
    // 1. 派生加密密钥
    const keys = await CryptoService.deriveKeys(masterPassword, email);

    // 2. 生成登录哈希用于服务器验证
    const passwordHash = await CryptoService.generatePasswordHash(
      masterPassword,
      email
    );

    // 3. 存储密钥（仅在内存中）
    this.setCryptoKeys(keys);

    // 4. 处理锁定密码
    let needsLockPassword = false;
    if (!CryptoService.hasLockPasswordData(email)) {
      needsLockPassword = true;
    } else if (lockPassword) {
      // 如果提供了锁定密码，更新存储的密钥
      const lockData = await CryptoService.encryptKeysWithLockPassword(
        keys,
        lockPassword,
        email
      );
      CryptoService.saveLockPasswordData(lockData);
    }

    return {
      user: {} as User, // 这里会在实际登录时填入
      token: '', // 这里会在实际登录时填入
      keys,
      needsLockPassword,
    };
  }

  /**
   * 使用锁定密码解锁
   */
  static async unlockWithLockPassword(
    email: string,
    lockPassword: string
  ): Promise<CryptoKeys | null> {
    const lockData = CryptoService.getLockPasswordData(email);
    if (!lockData) {
      return null;
    }

    try {
      const keys = await CryptoService.decryptKeysWithLockPassword(
        lockData,
        lockPassword
      );
      this.setCryptoKeys(keys);
      return keys;
    } catch {
      return null;
    }
  }

  /**
   * 设置或更新锁定密码
   */
  static async setLockPassword(
    email: string,
    lockPassword: string
  ): Promise<boolean> {
    const currentKeys = this.getCryptoKeys();
    if (!currentKeys) {
      return false;
    }

    try {
      const lockData = await CryptoService.encryptKeysWithLockPassword(
        currentKeys,
        lockPassword,
        email
      );
      CryptoService.saveLockPasswordData(lockData);
      return true;
    } catch {
      return false;
    }
  }

  static logout(): void {
    const user = this.getUser();
    this.removeToken();
    this.removeUser();
    this.removeCryptoKeys();

    // 清除锁定密码数据（可选）
    if (user) {
      // CryptoService.clearLockPasswordData(user.email) // 暂时保留，用户可选择是否清除
    }
  }

  static isAuthenticated(): boolean {
    return !!this.getToken() && !!this.getUser();
  }

  static isFullyAuthenticated(): boolean {
    return this.isAuthenticated() && this.hasCryptoKeys();
  }

  static isAdmin(): boolean {
    const user = this.getUser();
    return user?.role === 'admin';
  }
}
