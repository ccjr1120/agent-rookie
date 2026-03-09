import { Agent } from '@mariozechner/pi-agent-core';
import { getModel } from '@mariozechner/pi-ai';
import type { AgentConfig, ToolContext } from './types.js';
import { createReadTool } from './tools/read.js';
import { createWriteTool } from './tools/write.js';
import { createBashTool } from './tools/bash.js';

// Helper function
const createTools = (config: AgentConfig) => {
  const context: ToolContext = {
    cwd: process.cwd(),
  };

  const allTools = {
    read: createReadTool(context),
    write: createWriteTool(context),
    bash: createBashTool(context),
  };

  return config.enabledTools.map((name) => allTools[name as keyof typeof allTools]).filter(Boolean);
};

// Public API type
export interface RookieAgent {
  agent: Agent;
  state: any;
  subscribe: (fn: (event: any) => void) => any;
  prompt: (input: string | any, images?: any[]) => Promise<any>;
  abort: () => void;
  replaceMessages: (messages: any[]) => void;
  setModel: (provider: string, model: string) => void;
  setThinkingLevel: (level: any) => void;
}

// Factory function
export const createRookieAgent = (initialConfig: AgentConfig): RookieAgent => {
  let config = { ...initialConfig };

  const model = getModel(config.provider as any, config.model as any);

  // 如果配置了自定义 baseUrl，覆盖默认值
  if (config.baseUrl) {
    model.baseUrl = config.baseUrl;
  }

  const agent = new Agent({
    initialState: {
      model,
      systemPrompt: config.systemPrompt || '',
      thinkingLevel: config.thinkingLevel || 'off',
      tools: createTools(config),
      messages: [],
    },
    getApiKey: async (provider) => {
      return config.apiKey || process.env[`${provider.toUpperCase()}_API_KEY`];
    },
  });

  return {
    agent,

    get state() {
      return agent.state;
    },

    subscribe: (fn: (event: any) => void) => {
      return agent.subscribe(fn);
    },

    prompt: async (input: string | any, images?: any[]) => {
      return agent.prompt(input, images);
    },

    abort: () => {
      agent.abort();
    },

    replaceMessages: (messages: any[]) => {
      agent.replaceMessages(messages);
    },

    setModel: (provider: string, model: string) => {
      const newModel = getModel(provider as any, model as any);
      // 如果配置了自定义 baseUrl，覆盖默认值
      if (config.baseUrl) {
        newModel.baseUrl = config.baseUrl;
      }
      agent.setModel(newModel);
      config.provider = provider;
      config.model = model;
    },

    setThinkingLevel: (level: any) => {
      agent.setThinkingLevel(level);
      config.thinkingLevel = level;
    },
  };
};
