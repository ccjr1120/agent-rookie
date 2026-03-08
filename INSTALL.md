# Agent Rookie - 安装和使用指南

一个基于 [pi-mono](https://github.com/badlogic/pi-mono) 的简化版 AI Agent，支持 TUI 和 Web UI 两种交互方式。

## 系统要求

- Node.js >= 20.0.0
- Bun >= 1.0.0 (推荐) 或 npm/pnpm/yarn

## 安装

### 1. 克隆仓库

```bash
git clone https://github.com/ccjr1120/agent-rookie.git
cd agent-rookie
```

### 2. 安装依赖

使用 Bun (推荐):
```bash
bun install
```

或使用 npm:
```bash
npm install
```

### 3. 构建项目

```bash
bun run build
# 或
npm run build
```

## 配置

首次运行前，需要配置 API Keys。配置文件会自动创建在 `~/.agent-rookie/config.json`

```json
{
  "apiKeys": {
    "anthropic": "sk-ant-your-key-here",
    "openai": "sk-your-key-here"
  }
}
```

或者设置环境变量：
```bash
export ANTHROPIC_API_KEY=sk-ant-your-key-here
export OPENAI_API_KEY=sk-your-key-here
```

## 使用

### CLI 模式 (推荐)

```bash
# 自动启动服务器并连接
ar

# 继续上次会话
ar -c

# 指定会话 ID
ar --session <session-id>

# 手动指定服务器地址
ar --server http://localhost:17235
```

### 手动启动服务器

如果你想手动控制服务器：

```bash
# 启动服务器
cd packages/server
bun run start
# 或
npm run start

# 在另一个终端启动 CLI（禁用自动启动）
ar --no-auto-start
```

### Web UI 模式

1. 启动服务器（如果还没启动）:
```bash
cd packages/server
bun run start
```

2. 启动 Web 开发服务器:
```bash
cd packages/web
bun run dev
# 或
npm run dev
```

3. 在浏览器中打开 http://localhost:3000

## 开发

### 开发模式

```bash
# 同时启动所有包的开发模式
bun run dev

# 或单独启动某个包
cd packages/core && bun run dev
cd packages/server && bun run dev
cd packages/cli && bun run dev
cd packages/web && bun run dev
```

### 构建

```bash
# 构建所有包
bun run build

# 或单独构建
bun run build:core
bun run build:server
bun run build:cli
bun run build:web
```

### 代码格式化

```bash
# 检查格式
bun run lint

# 自动格式化
bun run format
```

## 项目结构

```
agent-rookie/
├── packages/
│   ├── core/      # 核心 Agent 逻辑
│   │   ├── src/
│   │   │   ├── agent.ts         # RookieAgent 类
│   │   │   ├── tools/           # 工具实现 (read, write, bash)
│   │   │   ├── config/          # 配置管理
│   │   │   ├── session/         # 会话管理
│   │   │   └── types.ts         # 类型定义
│   │   └── package.json
│   │
│   ├── server/    # Hono 服务器
│   │   ├── src/
│   │   │   ├── index.ts         # 服务器入口
│   │   │   ├── agent-manager.ts # Agent 实例管理
│   │   │   ├── ws-manager.ts    # WebSocket 管理
│   │   │   └── types.ts         # 类型定义
│   │   └── package.json
│   │
│   ├── cli/       # TUI 客户端
│   │   ├── src/
│   │   │   ├── index.ts         # CLI 入口
│   │   │   ├── client.ts        # WebSocket 客户端
│   │   │   └── server-launcher.ts # 服务器启动器
│   │   └── package.json
│   │
│   └── web/       # React Web 客户端
│       ├── src/
│       │   ├── main.tsx         # 入口
│       │   └── App.tsx          # 主应用
│       └── package.json
│
├── package.json   # 根配置
└── README.md
```

## 架构

```
┌─────────────────────────────────────────┐
│         客户端层                         │
│  ┌──────────┐      ┌──────────┐        │
│  │   CLI    │      │   Web    │        │
│  │  (TUI)   │      │ (React)  │        │
│  └──────────┘      └──────────┘        │
│         │                 │             │
│         └─── WebSocket ───┘             │
└─────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│      Server (Hono) - Port 17235         │
│  ┌───────────────────────────────────┐  │
│  │  Agent Manager + WebSocket Mgr    │  │
│  │  - 每个会话独立 Agent 实例        │  │
│  │  - 5分钟不活跃自动清理             │  │
│  │  - 断点续传支持                   │  │
│  └───────────────────────────────────┘  │
│  ┌───────────────────────────────────┐  │
│  │  Core (pi-agent-core + pi-ai)     │  │
│  │  - Agent 运行时                   │  │
│  │  - 工具系统 (read/write/bash)     │  │
│  │  - 会话管理 (JSONL)               │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│      LLM API (pi-ai)                    │
│  - 多提供商支持                         │
│  - OpenAI, Anthropic, Google, etc.     │
└─────────────────────────────────────────┘
```

## 核心特性

### Server (Port 17235)
- ✅ 每个会话独立 Agent 实例
- ✅ 5分钟不活跃自动清理
- ✅ 断点续传机制
- ✅ 健康检查端点 (`/api/health`)
- ✅ Info 级别日志

### CLI
- ✅ 命令: `ar`
- ✅ 自动启动服务器（可选）
- ✅ 简化的命令行界面
- ✅ 流式响应显示
- ✅ 会话管理

### Core
- ✅ 基于 pi-agent-core
- ✅ 工具: read, write, bash
- ✅ 会话管理（JSONL 存储）
- ✅ 配置管理
- ✅ 多 LLM 提供商支持

### Web
- ✅ React 界面
- ✅ WebSocket 实时通信
- ✅ 流式响应显示
- ✅ 会话管理

## 配置文件

配置文件位于 `~/.agent-rookie/config.json`:

```json
{
  "version": "1.0",
  "server": {
    "url": "http://localhost:17235",
    "port": 17235,
    "autoStart": true
  },
  "agent": {
    "provider": "anthropic",
    "model": "claude-sonnet-4-5-20250929",
    "systemPrompt": "You are a helpful AI assistant.",
    "thinkingLevel": "off",
    "temperature": 0.7,
    "maxTokens": 4096,
    "enabledTools": ["read", "write", "bash"]
  },
  "apiKeys": {
    "anthropic": "sk-ant-...",
    "openai": "sk-..."
  },
  "session": {
    "dir": "~/.agent-rookie/sessions",
    "autoSave": true,
    "saveInterval": 30000
  }
}
```

## 会话管理

会话以 JSONL 格式存储在 `~/.agent-rookie/sessions/`:

```
~/.agent-rookie/
├── config.json
├── logs/
│   └── server.log
└── sessions/
    ├── <session-id-1>.jsonl
    ├── <session-id-2>.jsonl
    └── ...
```

每个会话文件包含消息历史，每行一个 JSON 对象。

## 故障排除

### 端口被占用

如果端口 17235 被占用，修改配置文件中的端口：

```json
{
  "server": {
    "port": 17236
  }
}
```

### 服务器无法启动

检查日志文件：
```bash
tail -f ~/.agent-rookie/logs/server.log
```

### WebSocket 连接失败

1. 确保服务器正在运行
2. 检查防火墙设置
3. 验证服务器地址配置

## 贡献

欢迎提交 Issue 和 Pull Request！

## License

MIT

## 致谢

本项目基于以下优秀的开源项目：

- [pi-mono](https://github.com/badlogic/pi-mono) - AI agent toolkit
- [Hono](https://hono.dev/) - Web framework
- [Bun](https://bun.sh/) - JavaScript runtime
