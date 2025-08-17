# pnpm + Nx Monorepo 完整使用指南

## 目录
- [pnpm 基础行为](#pnpm-基础行为)
- [依赖管理策略](#依赖管理策略)
- [常用命令](#常用命令)
- [最佳实践](#最佳实践)
- [故障排除](#故障排除)

## pnpm 基础行为

### 1. 安装包的行为

#### 在根目录运行 `pnpm add <package>`
```bash
# ❌ 会失败，显示错误
pnpm add axios
# Error: Running this command will add the dependency to the workspace root, which might not be what you want - if you really meant it, make it explicit by running this command with the -w flag (or --ignore-workspace-root-check)
```

#### 在应用目录运行 `pnpm add <package>`
```bash
# ✅ 成功安装到当前应用
cd password-manager
pnpm add axios  # 安装到 password-manager/package.json
```

#### 正确的安装方式
```bash
# 安装到工作区根目录（所有应用共享）
pnpm add -w <package>

# 安装到特定应用
pnpm add <package> --filter <app-name>

# 开发依赖
pnpm add -w -D <package>
pnpm add -D <package> --filter <app-name>
```

### 2. 依赖解析优先级

```
应用 package.json > 根目录 package.json > node_modules
```

**示例**：
```typescript
// 如果同时存在：
// /package.json: "react": "^18.0.0" 
// /password-manager/package.json: "react": "^19.0.0"

// 在 password-manager 中：
import React from 'react' // 使用 19.0.0（应用级优先）

// 在其他应用中：
import React from 'react' // 使用 18.0.0（根目录版本）
```

## 依赖管理策略

### 核心原则：共享优先

1. **默认共享**：所有依赖优先放在工作区根目录
2. **特殊专用**：只有在特殊情况下才使用应用级依赖
3. **版本统一**：相同包名在整个 monorepo 中尽量使用相同版本

### 当前项目依赖结构

#### 根目录共享依赖 (`/package.json`)

**生产依赖**：
```json
{
  "dependencies": {
    // 前后端数据层共享
    "zod": "^4.0.17",                    // 数据验证 schema
    "@trpc/client": "^11.4.4",          // tRPC 客户端
    "@trpc/server": "^11.4.4",          // tRPC 服务端
    "@trpc/react-query": "^11.4.4",     // tRPC React 集成
    
    // 前端框架层
    "react": "19.0.0",                  // React 框架
    "react-dom": "19.0.0",              // React DOM
    "@tanstack/react-query": "^5.85.3", // 数据获取
    "@tanstack/react-router": "^1.131.22", // 路由管理
    "zustand": "^5.0.7",                // 状态管理
    "crypto-js": "^4.2.0",              // 客户端加密
    
    // 后端服务层
    "@tsndr/cloudflare-worker-jwt": "^3.2.0", // JWT 认证
    "bcryptjs": "^3.0.2"                // 密码哈希
  }
}
```

**开发依赖**：
```json
{
  "devDependencies": {
    // Nx 构建工具链
    "@nx/js": "21.4.0",
    "@nx/react": "^21.4.0", 
    "@nx/vite": "^21.4.0",
    "nx": "21.4.0",
    
    // TypeScript 工具链
    "typescript": "~5.8.2",
    "@types/node": "^20.0.0",
    "@types/react": "19.0.0",
    "@types/react-dom": "19.0.0",
    
    // 构建工具
    "vite": "^6.0.0",
    "@vitejs/plugin-react": "^4.2.0",
    "@tanstack/router-vite-plugin": "^1.131.22",
    
    // 测试工具
    "vitest": "^3.2.4",
    "@testing-library/react": "16.1.0",
    
    // CSS 工具链
    "tailwindcss": "^4.1.12",
    "@tailwindcss/postcss": "^4.1.12",
    
    // 部署工具
    "wrangler": "^4.30.0",
    "@cloudflare/workers-types": "^4.20250816.0"
  }
}
```

#### 应用级专用依赖

**前端应用** (`/password-manager/package.json`)：
```json
{
  "dependencies": {
    "antd": "^5.27.0",              // UI 组件库
    "@ant-design/icons": "^6.0.0"   // 图标库
  }
}
```

**后端应用** (`/backend-api/package.json`)：
```json
{
  "dependencies": {
    "hono": "^4.9.2"               // Web 框架
  }
}
```

### 何时使用应用级依赖

1. **版本冲突需求**
```bash
# 某个应用需要特定版本
pnpm add react@^17.0.0 --filter legacy-app
```

2. **应用特有的库**
```bash
# 只有前端需要的 UI 库
pnpm add @mui/material --filter password-manager

# 只有后端需要的数据库库
pnpm add prisma --filter backend-api
```

3. **平台特定依赖**
```bash
# 移动端特有
pnpm add react-native --filter mobile-app

# 桌面端特有
pnpm add electron --filter desktop-app
```

## 常用命令

### 安装依赖

```bash
# 安装项目所有依赖
pnpm install

# 安装特定应用的依赖
pnpm install --filter password-manager

# 递归安装所有应用依赖
pnpm install -r
```

### 添加新依赖

```bash
# 添加共享依赖（推荐）
pnpm add -w <package-name>
pnpm add -w -D <package-name>  # 开发依赖

# 添加应用特定依赖
pnpm add <package-name> --filter <app-name>
pnpm add -D <package-name> --filter <app-name>

# 示例
pnpm add -w axios                           # 所有应用可用
pnpm add lodash --filter password-manager   # 仅前端可用
pnpm add -D @types/express --filter backend-api  # 仅后端开发时可用
```

### 移除依赖

```bash
# 移除共享依赖
pnpm remove -w <package-name>

# 移除应用特定依赖
pnpm remove <package-name> --filter <app-name>
```

### 更新依赖

```bash
# 更新所有依赖
pnpm update

# 更新共享依赖
pnpm update -w

# 更新特定应用依赖
pnpm update --filter <app-name>

# 更新特定包到最新版本
pnpm add -w <package-name>@latest
```

### 查看依赖信息

```bash
# 查看所有依赖版本
pnpm list --depth=0

# 查看特定包的版本分布
pnpm list <package-name>

# 查看依赖关系树
pnpm why <package-name>

# 检查重复依赖
pnpm dedupe

# 检查过时依赖
pnpm outdated

# 安全审计
pnpm audit
```

### Nx 集成命令

```bash
# 运行单个应用
nx dev password-manager
nx build backend-api
nx test password-manager

# 运行多个应用
nx run-many -t dev -p password-manager,backend-api
nx run-many -t build
nx run-many -t test --parallel

# 项目图表
nx graph

# 受影响的项目
nx affected:build
nx affected:test
```

## 最佳实践

### 1. 新依赖添加流程

```bash
# Step 1: 默认尝试共享依赖
pnpm add -w <package-name>

# Step 2: 测试所有应用是否正常
pnpm nx run-many -t build

# Step 3: 如果有冲突，再考虑应用级依赖
pnpm remove -w <package-name>
pnpm add <package-name> --filter <specific-app>
```

### 2. 版本管理原则

- **使用语义化版本**：`^` 用于兼容更新，`~` 用于补丁更新
- **锁定关键版本**：React、TypeScript 等核心依赖使用精确版本
- **定期同步**：定期检查和统一依赖版本

```json
{
  "react": "19.0.0",           // 精确版本，避免意外更新
  "axios": "^1.6.0",          // 兼容更新，获取新功能
  "lodash": "~4.17.21"        // 仅补丁更新，最小风险
}
```

### 3. 依赖分类策略

| 依赖类型 | 安装位置 | 示例 |
|---------|---------|------|
| 核心框架 | 根目录 | React, TypeScript, Nx |
| 数据层 | 根目录 | tRPC, Zod, 加密库 |
| 构建工具 | 根目录 | Vite, Vitest, TailwindCSS |
| UI 库 | 应用级 | Antd, MUI |
| 后端框架 | 应用级 | Hono, Express |
| 平台特定 | 应用级 | React Native, Electron |

### 4. 性能优化

```bash
# 使用 .npmrc 配置
echo "shamefully-hoist=true" >> .npmrc
echo "prefer-workspace-packages=true" >> .npmrc

# 清理缓存
pnpm store prune

# 验证安装
pnpm store status
```

## 故障排除

### 常见问题

#### 1. 依赖冲突

**问题**：不同应用需要同一包的不同版本

**解决**：
```bash
# 查看冲突
pnpm list <package-name>

# 统一到根目录版本
pnpm add -w <package-name>@<version>
pnpm remove <package-name> --filter <app-name>

# 或保持不同版本
pnpm add <package-name>@<different-version> --filter <specific-app>
```

#### 2. 模块找不到

**问题**：`Cannot find module 'xxx'`

**解决**：
```bash
# 检查依赖是否安装
pnpm list <package-name>

# 重新安装
pnpm install

# 清理并重新安装
rm -rf node_modules
rm pnpm-lock.yaml
pnpm install
```

#### 3. 版本不匹配

**问题**：TypeScript 类型错误或运行时版本冲突

**解决**：
```bash
# 检查版本分布
pnpm list --depth=0 | grep <package-name>

# 统一版本
pnpm add -w <package-name>@<target-version>
```

#### 4. 构建失败

**问题**：某个应用构建失败但其他正常

**解决**：
```bash
# 检查应用特定依赖
cd <app-directory>
pnpm list

# 重新安装应用依赖
pnpm install --filter <app-name>

# 检查 workspace 配置
cat pnpm-workspace.yaml
```

### 调试命令

```bash
# 详细安装日志
pnpm install --reporter=append-only

# 检查 workspace 配置
pnpm recursive exec -- pwd

# 检查符号链接
ls -la node_modules/.pnpm

# 验证 package.json
pnpm config list
```

### 环境重置

```bash
# 完全重置 pnpm 环境
rm -rf node_modules
rm -rf */node_modules
rm pnpm-lock.yaml
pnpm store prune
pnpm install
```

## 快速参考

### 常用命令速查

```bash
# 安装
pnpm add -w <pkg>              # 共享依赖
pnpm add <pkg> --filter <app>  # 应用依赖
pnpm install                   # 安装所有

# 运行
nx dev <app>                   # 单个应用
nx run-many -t dev            # 多个应用

# 检查
pnpm list                     # 依赖列表
pnpm outdated                 # 过时依赖
pnpm audit                    # 安全检查

# 清理
pnpm store prune              # 清理缓存
rm -rf node_modules && pnpm i # 重新安装
```

### 依赖策略决策树

```
需要添加新依赖？
├─ 多个应用都需要？
│  ├─ 是 → pnpm add -w <pkg>
│  └─ 否 → 继续判断
├─ 只有特定应用需要？
│  ├─ 是 → pnpm add <pkg> --filter <app>
│  └─ 否 → 重新评估需求
└─ 有版本冲突？
   ├─ 是 → 使用应用级依赖
   └─ 否 → 使用共享依赖
```

---

**最后更新**: 2025-08-16  
**适用版本**: pnpm 9.7.1+, Nx 21.4.0+