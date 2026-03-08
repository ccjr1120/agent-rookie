import type { AgentMessage, ThinkingLevel } from '@mariozechner/pi-agent-core';

export interface AgentConfig {
  provider: string;
  model: string;
  apiKey?: string;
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
