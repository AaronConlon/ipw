# IPW Monorepo 共享依赖策略

## 核心原则：共享优先

### 🎯 **策略说明**
1. **默认共享**：所有依赖优先放在工作区根目录
2. **特殊专用**：只有在特殊情况下才使用应用级依赖
3. **版本统一**：相同包名在整个 monorepo 中尽量使用相同版本

## 依赖优先级规则

### 解析顺序
```
应用 package.json > 根 package.json > node_modules
```

### 版本冲突时的行为
```typescript
// 如果同时存在：
// /package.json: "react": "^18.0.0" 
// /app/package.json: "react": "^19.0.0"

// 在 app 中：
import React from 'react' // 使用 19.0.0（应用级优先）

// 在其他应用中：
import React from 'react' // 使用 18.0.0（根目录版本）
```

## 当前依赖重构计划

### 1. **移动到根目录的依赖**

将以下依赖从应用目录移到根目录：

```bash
# 当前在 password-manager/package.json 中的依赖
@tanstack/react-query
@tanstack/react-query-devtools  
@tanstack/react-router
@tanstack/router-vite-plugin
crypto-js
@types/crypto-js
zustand

# 当前在 backend-api/package.json 中的重复依赖
@cloudflare/workers-types (已在根目录)
wrangler (已在根目录)
```

### 2. **保留应用级的依赖**

```bash
# password-manager 特有
antd                    # UI 库，只有前端需要
@ant-design/icons       # 图标库，只有前端需要

# backend-api 特有  
hono                    # Web 框架，只有后端需要
```

### 3. **优化后的结构**

**根目录** `/package.json`:
```json
{
  "dependencies": {
    // 前后端共享
    "zod": "^4.0.17",
    "@trpc/client": "^11.4.4", 
    "@trpc/server": "^11.4.4",
    
    // 前端共享（多个前端应用时）
    "react": "19.0.0",
    "react-dom": "19.0.0", 
    "@trpc/react-query": "^11.4.4",
    "@tanstack/react-query": "^5.85.3",
    "@tanstack/react-router": "^1.131.21",
    "zustand": "^5.0.7",
    "crypto-js": "^4.2.0",
    
    // 后端共享
    "@tsndr/cloudflare-worker-jwt": "^3.2.0",
    "bcryptjs": "^3.0.2"
  },
  "devDependencies": {
    // 构建工具
    "@nx/*": "21.4.0",
    "typescript": "~5.8.2",
    "vite": "^6.0.0", 
    "vitest": "^3.2.4",
    
    // 前端开发工具
    "@tanstack/react-query-devtools": "^5.85.3",
    "@tanstack/router-vite-plugin": "^1.131.22",
    "@types/crypto-js": "^4.2.2",
    
    // 后端/部署工具
    "wrangler": "^4.30.0",
    "@cloudflare/workers-types": "^4.20250816.0",
    
    // CSS 工具
    "tailwindcss": "^4.1.12",
    "@tailwindcss/postcss": "^4.1.12",
    "autoprefixer": "^10.4.21",
    "postcss": "^8.5.6"
  }
}
```

**前端应用** `/password-manager/package.json`:
```json
{
  "dependencies": {
    "antd": "^5.27.0",
    "@ant-design/icons": "^6.0.0"
  }
}
```

**后端应用** `/backend-api/package.json`:
```json
{
  "dependencies": {
    "hono": "^4.9.2"
  }
}
```

## 特殊情况的应用级依赖

### 何时使用应用级依赖？

1. **版本冲突需求**
```bash
# 某个应用需要特定版本
pnpm add react@^17.0.0 --filter legacy-app
# 其他应用继续使用根目录的 react@^19.0.0
```

2. **应用特有的库**
```bash
# 只有移动端应用需要
pnpm add react-native --filter mobile-app

# 只有桌面应用需要  
pnpm add electron --filter desktop-app
```

3. **实验性功能**
```bash
# 在特定应用中测试新版本
pnpm add @experimental/new-lib --filter test-app
```

4. **平台特定依赖**
```bash
# Windows 特定
pnpm add node-windows --filter windows-service

# 数据库特定
pnpm add mongodb --filter user-service
pnpm add redis --filter cache-service
```

## 依赖冲突检测

### 检查命令
```bash
# 查看所有依赖版本
pnpm list --depth=0

# 查看特定包的版本分布
pnpm list react

# 检查重复依赖
pnpm dedupe

# 查看依赖树
pnpm why <package-name>
```

### 解决冲突
```bash
# 统一版本到根目录
pnpm add -w react@^19.0.0
pnpm remove react --filter password-manager

# 或者明确使用不同版本
pnpm add react@^17.0.0 --filter legacy-component
```

## 实际操作示例

### 添加新的共享依赖
```bash
# 1. 默认添加到根目录
pnpm add -w axios

# 2. 所有应用都可以使用
# 在任何应用中: import axios from 'axios'
```

### 添加应用特定依赖
```bash
# 只有特定应用需要
pnpm add three --filter 3d-viewer-app
pnpm add express --filter api-gateway
```

### 依赖升级策略
```bash
# 1. 升级共享依赖（影响所有应用）
pnpm update -w

# 2. 升级特定应用依赖
pnpm update --filter password-manager

# 3. 升级特定包
pnpm add -w react@latest
```

## 最佳实践

### 1. **新依赖添加流程**
```bash
# Step 1: 默认尝试共享依赖
pnpm add -w <package-name>

# Step 2: 测试所有应用是否正常
pnpm nx run-many -t build -p password-manager,backend-api

# Step 3: 如果有冲突，再考虑应用级依赖
pnpm remove -w <package-name>
pnpm add <package-name> --filter <specific-app>
```

### 2. **版本管理**
- 使用 `^` 进行语义化版本控制
- 关键依赖锁定精确版本
- 定期同步依赖版本

### 3. **监控和维护**
```bash
# 定期检查
pnpm audit                    # 安全审计
pnpm outdated                 # 过时依赖
pnpm list --depth=0 | grep -E "WARN|ERROR"  # 冲突检查
```

## 依赖使用验证

### TypeScript 类型检查
```typescript
// 如果有版本冲突，TypeScript 会警告
import { Component } from 'react' // 类型基于实际解析的版本

// 可以通过 import maps 明确指定
import { Component } from 'react-17' // 如果配置了路径映射
```

### 运行时版本检查
```typescript
// 检查实际使用的版本
import React from 'react'
console.log(React.version) // 实际加载的版本

import { version } from 'lodash/package.json'
console.log(version) // lodash 版本
```

这种"共享优先"的策略既保持了依赖的统一性，又提供了必要的灵活性来处理特殊情况。