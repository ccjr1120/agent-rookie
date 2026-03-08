# Agent Rookie

一个基于 [pi-mono](https://github.com/badlogic/pi-mono) 的简化版 AI Agent，支持 TUI 和 Web UI 两种交互方式。

## 特性

- 🤖 **简化版 Agent** - 基于 pi-agent-core 的核心功能
- 💻 **TUI 界面** - 使用 pi-tui 的终端用户界面
- 🌐 **Web UI** - 基于 React 和 pi-web-ui 的 Web 界面
- 🔧 **工具系统** - 支持文件读写和命令执行
- 💾 **会话管理** - JSONL 格式的会话持久化
- 🔌 **多提供商** - 支持 OpenAI、Anthropic、Google 等多个 LLM 提供商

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
│  └───────────────────────────────────┘  │
│  ┌───────────────────────────────────┐  │
│  │  Core (pi-agent-core + pi-ai)     │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

## 快速开始

### 安装依赖

```bash
bun install
```

### 构建

```bash
bun run build
```

### 运行

#### CLI 模式

```bash
# 自动启动服务器并连接
ar

# 指定会话
ar --session <session-id>

# 继续上次会话
ar -c
```

#### Web 模式

```bash
# 启动服务器
cd packages/server
bun run start

# 访问 http://localhost:17235
```

## 配置

配置文件位于 `~/.agent-rookie/config.json`

```json
{
  "server": {
    "url": "http://localhost:17235",
    "port": 17235,
    "autoStart": true
  },
  "agent": {
    "provider": "anthropic",
    "model": "claude-sonnet-4-5-20250929",
    "enabledTools": ["read", "write", "bash"]
  },
  "apiKeys": {
    "anthropic": "sk-ant-...",
    "openai": "sk-..."
  }
}
```

## 开发

```bash
# 开发模式（所有包）
bun run dev

# 单独开发某个包
cd packages/core && bun run dev
cd packages/server && bun run dev
cd packages/cli && bun run dev
cd packages/web && bun run dev
```

## 项目结构

```
agent-rookie/
├── packages/
│   ├── core/      # 核心 Agent 逻辑
│   ├── server/    # Hono 服务器
│   ├── cli/       # TUI 客户端
│   └── web/       # React Web 客户端
├── package.json
└── README.md
```

## License

MIT

## 致谢

本项目基于以下优秀的开源项目：

- [pi-mono](https://github.com/badlogic/pi-mono) - AI agent toolkit
- [Hono](https://hono.dev/) - Web framework
- [Bun](https://bun.sh/) - JavaScript runtime
