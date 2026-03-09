import type { AgentMessage, ThinkingLevel, AgentEvent } from '@mariozechner/pi-agent-core';
import type { ImageContent } from '@mariozechner/pi-ai';

// Re-export types needed by server
export type { AgentEvent, ThinkingLevel, ImageContent, AgentMessage };

// WebSocket 消息类型
export type ClientMessage =
  | PromptMessage
  | AbortMessage
  | ContinueMessage
  | SetModelMessage
  | SetThinkingMessage;

export interface PromptMessage {
  type: 'prompt';
  content: string;
  images?: ImageContent[];
}

export interface AbortMessage {
  type: 'abort';
}

export interface ContinueMessage {
  type: 'continue';
}

export interface SetModelMessage {
  type: 'set_model';
  provider: string;
  model: string;
}

export interface SetThinkingMessage {
  type: 'set_thinking';
  level: ThinkingLevel;
}

export type ServerMessage = AgentEvent | ErrorMessage | ConnectedMessage;

export interface ErrorMessage {
  type: 'error';
  error: string;
  code?: string;
}

export interface ConnectedMessage {
  type: 'connected';
  sessionId: string;
  config: {
    provider: string;
    model: string;
    thinkingLevel: ThinkingLevel;
    enabledTools: string[];
  };
}

export interface AgentConfig {
  provider: string;
  model: string;
  apiKey?: string;
  baseUrl?: string; // 自定义 API 端点
  systemPrompt?: string;
  thinkingLevel?: ThinkingLevel;
  maxTokens?: number;
  temperature?: number;
  enabledTools: string[];
}

export interface SessionData {
  id: string;
  name: string;
  messages: AgentMessage[];
  config: AgentConfig;
  createdAt: number;
  updatedAt: number;
}

export interface SessionMetadata {
  id: string;
  name: string;
  messageCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface ToolContext {
  cwd: string;
  signal?: AbortSignal;
}

export interface AppConfig {
  version: string;
  server: {
    url: string;
    port: number;
    autoStart: boolean;
  };
  agent: AgentConfig;
  apiKeys: Record<string, string>;
  session: {
    dir: string;
    autoSave: boolean;
    saveInterval: number;
  };
  cli: {
    theme: string;
    editor: {
      multiline: boolean;
      autocomplete: boolean;
    };
  };
  web: {
    theme: string;
    port: number;
  };
}

export interface ToolRestrictions {
  bash: {
    allowedCommands?: string[];
    blockedCommands?: string[];
    allowedPaths?: string[];
  };
  write: {
    allowedPaths?: string[];
    blockedPaths?: string[];
  };
  read: {
    allowedPaths?: string[];
    blockedPaths?: string[];
  };
}
