# IPW 密码管理系统 - 客户端加密架构

## 概述

IPW 密码管理系统采用了类似 Bitwarden 的端到端加密架构，确保用户的敏感数据在客户端加密后才传输到服务器，服务器无法访问用户的明文密码数据。

## 加密架构

### 1. 密钥派生 (Key Derivation)

使用 PBKDF2 密钥派生函数从用户的主密码生成加密密钥：

```
输入: 主密码 + 用户邮箱（作为盐值）
算法: PBKDF2-SHA256
迭代次数: 100,000
输出: 512位主密钥
```

主密钥进一步分割为：
- 256位加密密钥 (用于数据加密)
- 256位MAC密钥 (用于完整性验证)

### 2. 登录验证

为了验证用户身份而不暴露主密码：

```
登录哈希 = PBKDF2(主密钥, 主密码, 1次迭代)
```

只有登录哈希发送到服务器进行验证。

### 3. 数据加密

所有敏感数据使用 AES-256-CBC 加密：

```
加密过程:
1. 生成随机IV (128位)
2. 使用AES-256-CBC加密明文
3. 计算HMAC-SHA256用于完整性验证
4. 返回: {encryptedString, iv, mac}
```

### 4. 数据存储

服务器数据库中存储的所有密码字段都是加密后的JSON字符串：

```json
{
  "title": "{\"encryptedString\":\"...\",\"iv\":\"...\",\"mac\":\"...\"}",
  "username": "{\"encryptedString\":\"...\",\"iv\":\"...\",\"mac\":\"...\"}",
  "password": "{\"encryptedString\":\"...\",\"iv\":\"...\",\"mac\":\"...\"}",
  "url": "{\"encryptedString\":\"...\",\"iv\":\"...\",\"mac\":\"...\"}",
  "notes": "{\"encryptedString\":\"...\",\"iv\":\"...\",\"mac\":\"...\"}"
}
```

## 前端架构变更

### 1. 路由结构

使用 TanStack Router 实现：

```
/                    -> 根路由（重定向逻辑）
/login              -> 登录页面
/unlock             -> 解锁页面（重新输入主密码）
/dashboard          -> 主仪表板
/dashboard/         -> 密码列表页面
```

### 2. 认证流程

1. **首次登录**：
   - 输入邮箱和主密码
   - 客户端派生加密密钥
   - 生成登录哈希发送到服务器验证
   - 密钥存储在内存中（sessionStorage用于用户信息）

2. **会话恢复**：
   - 如果有登录令牌但没有加密密钥
   - 重定向到解锁页面重新输入主密码
   - 重新派生密钥

3. **数据操作**：
   - 所有密码数据在客户端加密后发送
   - 从服务器获取的数据在客户端解密显示

### 3. Suspense 和加载状态

- 所有页面组件使用 React.lazy() 懒加载
- Suspense 边界提供加载状态
- 路由级别的加载保护

## 安全特性

### 1. 零知识架构
- 服务器无法访问用户的明文数据
- 主密码从不发送到服务器
- 加密密钥只存在于客户端内存中

### 2. 数据完整性
- 所有加密数据包含 HMAC 签名
- 防止数据篡改攻击

### 3. 会话安全
- 加密密钥存储在内存中，页面刷新后需要重新输入主密码
- JWT 令牌存储在 sessionStorage 中
- 自动登出机制

### 4. 权限控制
- 移除了管理员查看他人数据的功能
- 每个用户只能访问自己的加密数据

## API 变更

### 1. 数据格式变更

**旧格式**：
```json
{
  "title": "Gmail",
  "username": "user@example.com",
  "password": "secret123"
}
```

**新格式**：
```json
{
  "title": {
    "encryptedString": "base64-encrypted-data",
    "iv": "base64-iv",
    "mac": "base64-hmac"
  },
  "username": {
    "encryptedString": "base64-encrypted-data", 
    "iv": "base64-iv",
    "mac": "base64-hmac"
  },
  "password": {
    "encryptedString": "base64-encrypted-data",
    "iv": "base64-iv", 
    "mac": "base64-hmac"
  }
}
```

### 2. 移除的端点
- `/trpc/passwords.getAllPasswords` (管理员查看所有密码)
- `/debug/users` (调试端点)

### 3. 更新的端点
- `searchPasswords` 现在只搜索用户自己的数据
- 所有密码 CRUD 操作现在处理加密数据

## 使用说明

### 开发环境启动

```bash
# 重新创建数据库（清除旧的明文数据）
rm -rf backend-api/.wrangler/state/v3/d1
pnpm exec wrangler d1 migrations apply ipw-database --local --config backend-api/wrangler.toml

# 启动开发服务器
pnpm dev
```

### 数据迁移

现有的明文密码数据需要重新加密。建议：
1. 导出现有数据
2. 重新创建数据库
3. 用户重新添加密码（会自动加密）

## 注意事项

1. **主密码安全**：主密码是解密所有数据的唯一密钥，一旦丢失无法恢复数据
2. **性能考虑**：客户端加密/解密会增加一定的计算开销
3. **搜索限制**：由于数据加密，无法在服务器端进行高效的全文搜索
4. **备份策略**：建议用户定期导出加密数据进行备份

## 未来改进

1. **密钥拉伸增强**：考虑使用 Argon2 替代 PBKDF2
2. **生物识别支持**：集成 WebAuthn 支持
3. **安全共享**：实现加密的密码共享功能
4. **审计日志**：添加操作审计功能