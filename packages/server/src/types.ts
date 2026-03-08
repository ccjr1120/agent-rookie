import type { AgentEvent, ImageContent, ThinkingLevel } from '@agent-rookie/core';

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
