# IPW Monorepo 最终依赖结构

## 重构完成 ✅

### 工作区根目录 (`/package.json`)

**生产依赖** (所有应用共享):
```json
{
  // 前后端数据层共享
  "zod": "^4.0.17",                    // 数据验证 schema
  "@trpc/client": "^11.4.4",          // tRPC 客户端
  "@trpc/server": "^11.4.4",          // tRPC 服务端
  "@trpc/react-query": "^11.4.4",     // tRPC React 集成
  
  // 前端框架层 (多前端应用时共享)
  "react": "19.0.0",                  // React 框架
  "react-dom": "19.0.0",              // React DOM
  "@tanstack/react-query": "^5.85.3", // 数据获取
  "@tanstack/react-router": "^1.131.22", // 路由管理
  "zustand": "^5.0.7",                // 状态管理
  "crypto-js": "^4.2.0",              // 客户端加密
  
  // 后端服务层
  "@tsndr/cloudflare-worker-jwt": "^3.2.0", // JWT 认证
  "bcryptjs": "^3.0.2",               // 密码哈希
  
  // 遗留依赖 (待清理)
  "react-router-dom": "6.29.0"        // 被 TanStack Router 替代
}
```

**开发依赖** (构建和开发工具):
```json
{
  // Nx 构建工具链
  "@nx/js": "21.4.0",
  "@nx/react": "^21.4.0", 
  "@nx/vite": "^21.4.0",
  "@nx/web": "21.4.0",
  "nx": "21.4.0",
  
  // TypeScript 工具链
  "typescript": "~5.8.2",
  "@types/node": "^20.0.0",
  "@types/react": "19.0.0",
  "@types/react-dom": "19.0.0",
  "@types/crypto-js": "^4.2.2",
  
  // 构建工具
  "vite": "^6.0.0",
  "@vitejs/plugin-react": "^4.2.0",
  "@tanstack/router-vite-plugin": "^1.131.22",
  
  // 测试工具
  "vitest": "^3.2.4",
  "@vitest/coverage-v8": "^3.0.5",
  "@vitest/ui": "^3.2.4",
  "@testing-library/dom": "10.4.0",
  "@testing-library/react": "16.1.0",
  
  // CSS 工具链
  "tailwindcss": "^4.1.12",
  "@tailwindcss/postcss": "^4.1.12", 
  "autoprefixer": "^10.4.21",
  "postcss": "^8.5.6",
  
  // 部署工具
  "wrangler": "^4.30.0",
  "@cloudflare/workers-types": "^4.20250816.0",
  
  // 开发调试工具
  "@tanstack/react-query-devtools": "^5.85.3",
  "prettier": "^2.6.2"
}
```

### 前端应用 (`/password-manager/package.json`)

**仅前端特有的 UI 库**:
```json
{
  "dependencies": {
    "antd": "^5.27.0",              // UI 组件库
    "@ant-design/icons": "^6.0.0"   // 图标库
  }
}
```

### 后端应用 (`/backend-api/package.json`)

**仅后端特有的 Web 框架**:
```json
{
  "dependencies": {
    "hono": "^4.9.2"               // 轻量级 Web 框架
  }
}
```

## 依赖解析优先级

### 实际使用示例

在 **password-manager** 应用中：
```typescript
// 这些来自根目录 (共享)
import { z } from 'zod'                    // 根目录版本
import { useQuery } from '@tanstack/react-query' // 根目录版本
import { createRouter } from '@tanstack/react-router' // 根目录版本

// 这些来自应用目录 (专用)
import { Button } from 'antd'              // 应用级版本
import { UserOutlined } from '@ant-design/icons' // 应用级版本
```

在 **backend-api** 应用中：
```typescript
// 这些来自根目录 (共享)
import { z } from 'zod'                    // 根目录版本
import bcrypt from 'bcryptjs'             // 根目录版本
import jwt from '@tsndr/cloudflare-worker-jwt' // 根目录版本

// 这些来自应用目录 (专用)
import { Hono } from 'hono'                // 应用级版本
```

在 **其他新应用**中：
```typescript
// 所有依赖都来自根目录 (除非特别指定)
import React from 'react'                 // 根目录版本
import { z } from 'zod'                    // 根目录版本
```

## 添加新依赖的标准流程

### 1. 默认添加到共享依赖
```bash
# 生产依赖
pnpm add -w <package-name>

# 开发依赖
pnpm add -w -D <package-name>

# 示例
pnpm add -w axios                    # API 客户端
pnpm add -w -D @types/node           # 类型定义
```

### 2. 验证是否需要应用级依赖
```bash
# 测试构建是否成功
pnpm nx run-many -t build -p password-manager,backend-api

# 如果有冲突或只有特定应用需要，再使用应用级
pnpm remove -w <package-name>
pnpm add <package-name> --filter <app-name>
```

### 3. 常见应用级依赖场景

**前端 UI 库** (只有前端需要):
```bash
pnpm add @mui/material --filter password-manager
pnpm add react-hook-form --filter password-manager
```

**后端服务库** (只有后端需要):
```bash
pnpm add express --filter backend-api
pnpm add prisma --filter backend-api
```

**平台特定库**:
```bash
pnpm add react-native --filter mobile-app
pnpm add electron --filter desktop-app
```

## 版本冲突处理

### 检查版本分布
```bash
pnpm list react                    # 查看 react 在各应用中的版本
pnpm list --depth=0                # 查看所有顶级依赖
pnpm why <package-name>             # 查看依赖关系树
```

### 解决冲突
```bash
# 统一到根目录版本
pnpm add -w react@^19.0.0
pnpm remove react --filter password-manager

# 或明确使用不同版本
pnpm add react@^18.0.0 --filter legacy-app
```

## 清理建议

### 移除未使用的依赖
```bash
# 检查过时依赖
pnpm outdated

# 移除未使用的包
pnpm prune

# 安全审计
pnpm audit
```

### 即将清理的依赖
- `react-router-dom`: 已被 `@tanstack/react-router` 替代
- `@types/bcryptjs`: bcryptjs 自带类型定义

## 总结

### ✅ 优化效果
1. **减少重复**: 从 3 个地方的重复依赖减少到 1 个共享依赖
2. **版本统一**: 所有应用使用相同版本的核心库
3. **清晰职责**: 共享 vs 专用依赖明确区分
4. **易于维护**: 升级依赖只需在根目录操作

### 🎯 使用规则
- **共享优先**: 新依赖默认添加到根目录
- **特殊专用**: 只有应用特有需求才使用应用级依赖
- **版本检查**: 定期检查和统一依赖版本
- **冲突解决**: 优先使用根目录版本解决冲突

这种依赖管理策略确保了项目的可维护性和一致性，同时保持了必要的灵活性。