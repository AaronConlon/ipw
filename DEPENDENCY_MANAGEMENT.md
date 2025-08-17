# IPW Monorepo 依赖管理指南

## 依赖分类原则

### 1. **工作区根目录依赖** (`/package.json`)

**适用场景**：
- 前后端共享的库
- 构建和开发工具
- 全局类型定义
- Nx 相关包

**当前公共依赖**：
```bash
# 前后端共享
zod                        # 数据验证 schema
@trpc/client              # tRPC 客户端
@trpc/server              # tRPC 服务端
@trpc/react-query         # tRPC React 集成

# 前端框架（如果多个前端应用）
react
react-dom

# 构建工具
@nx/*                     # Nx 工具链
typescript               # TypeScript 编译器
vite                     # 构建工具
vitest                   # 测试框架

# 部署工具
wrangler                 # Cloudflare 部署
@cloudflare/workers-types # Cloudflare 类型

# CSS 框架
tailwindcss
@tailwindcss/postcss
autoprefixer
postcss
```

### 2. **前端应用依赖** (`password-manager/package.json`)

**适用场景**：
- 前端特有的 UI 库
- 前端专用工具
- 应用特定的库

**建议依赖**：
```bash
# UI 组件
antd                     # UI 组件库
@ant-design/icons        # 图标库

# 路由和状态管理
@tanstack/react-router   # 路由
@tanstack/router-vite-plugin # 路由插件
zustand                  # 状态管理

# 加密库（前端专用）
crypto-js                # 客户端加密
@types/crypto-js         # 类型定义

# 开发工具
@tanstack/react-query-devtools # 开发调试
```

### 3. **后端应用依赖** (`backend-api/package.json`)

**适用场景**：
- 后端专用框架
- 服务端特有库

**建议依赖**：
```bash
# Web 框架
hono                     # 轻量级 Web 框架

# 认证和加密
@tsndr/cloudflare-worker-jwt # JWT 库
bcryptjs                 # 密码哈希
```

## 依赖安装命令

### 安装到工作区根目录

```bash
# 生产依赖
pnpm add -w <package-name>

# 开发依赖  
pnpm add -w -D <package-name>

# 示例
pnpm add -w zod @trpc/server
pnpm add -w -D typescript @nx/react
```

### 安装到特定应用

```bash
# 前端应用
pnpm add <package-name> --filter password-manager
pnpm add -D <package-name> --filter password-manager

# 后端应用
pnpm add <package-name> --filter backend-api

# 示例
pnpm add antd --filter password-manager
pnpm add express --filter backend-api
```

### 批量操作

```bash
# 安装所有依赖
pnpm install

# 更新特定应用的依赖
pnpm update --filter password-manager

# 删除依赖
pnpm remove <package-name> --filter <app-name>
pnpm remove -w <package-name>  # 从根目录删除
```

## 常见依赖场景

### 1. **添加新的 UI 库**

```bash
# 前端应用特有
pnpm add @mui/material --filter password-manager
```

### 2. **添加数据库 ORM**

```bash
# 后端应用特有
pnpm add prisma --filter backend-api
pnpm add -D @types/prisma --filter backend-api
```

### 3. **添加测试库**

```bash
# 如果多个应用都用，安装到根目录
pnpm add -w -D jest @testing-library/react

# 如果只有前端用
pnpm add -D @testing-library/user-event --filter password-manager
```

### 4. **添加共享工具库**

```bash
# 前后端都可能用到
pnpm add -w lodash date-fns
pnpm add -w -D @types/lodash
```

### 5. **添加构建插件**

```bash
# 构建相关，安装到根目录
pnpm add -w -D @vitejs/plugin-react vite-plugin-pwa
```

## 依赖冲突解决

### 版本统一
```bash
# 检查依赖版本
pnpm list --depth=0

# 更新到最新版本
pnpm update

# 安装特定版本
pnpm add -w react@^18.0.0
```

### Peer Dependency 警告
```bash
# 查看详细信息
pnpm install --shamefully-hoist

# 或在 .npmrc 中配置
echo "shamefully-hoist=true" >> .npmrc
```

## 最佳实践

### 1. **依赖放置原则**
- 🔄 **共享**: 多个应用使用 → 根目录
- 🎯 **专用**: 单个应用使用 → 应用目录
- 🛠 **工具**: 构建/开发工具 → 根目录 devDependencies

### 2. **版本管理**
- 使用 `^` 允许小版本更新
- 核心依赖使用精确版本
- 定期更新依赖

### 3. **性能优化**
- 避免重复安装相同依赖
- 使用 pnpm 的符号链接特性
- 定期清理未使用的依赖

### 4. **安全考虑**
- 定期审计依赖安全性
- 避免安装不必要的依赖
- 使用 lock 文件锁定版本

## 工作区配置

查看 `pnpm-workspace.yaml`:
```yaml
packages:
  - 'packages/*'        # 共享包
  - 'password-manager'   # 前端应用
  - 'backend-api'        # 后端应用
  - 'official-website'   # 其他应用
  - 'cli'               # CLI 工具
```

## 常用检查命令

```bash
# 查看依赖树
pnpm list

# 查看过时依赖
pnpm outdated

# 查看重复依赖
pnpm list --depth=0 | grep -E "duplicate|conflicting"

# 清理无用依赖
pnpm prune

# 验证依赖完整性
pnpm audit
```