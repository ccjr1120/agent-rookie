import { Agent } from '@mariozechner/pi-agent-core';
import { getModel } from '@mariozechner/pi-ai';
import type { AgentConfig, ToolContext } from './types.js';
import { createReadTool } from './tools/read.js';
import { createWriteTool } from './tools/write.js';
import { createBashTool } from './tools/bash.js';

export class RookieAgent {
  public agent: Agent;
  private config: AgentConfig;

  constructor(config: AgentConfig) {
    this.config = config;

    const model = getModel(config.provider, config.model);

    this.agent = new Agent({
      initialState: {
        model,
        systemPrompt: config.systemPrompt || '',
        thinkingLevel: config.thinkingLevel || 'off',
        tools: this.createTools(),
        messages: [],
      },
      getApiKey: async (provider) => {
        return config.apiKey || process.env[`${provider.toUpperCase()}_API_KEY`];
      },
    });
  }

  private createTools() {
    const context: ToolContext = {
      cwd: process.cwd(),
    };

    const allTools = {
      read: createReadTool(context),
      write: createWriteTool(context),
      bash: createBashTool(context),
    };

    return this.config.enabledTools
      .map((name) => allTools[name as keyof typeof allTools])
      .filter(Boolean);
  }

  get state() {
    return this.agent.state;
  }

  subscribe(fn: (event: any) => void) {
    return this.agent.subscribe(fn);
  }

  async prompt(input: string | any, images?: any[]) {
    return this.agent.prompt(input, images);
  }

  abort() {
    this.agent.abort();
  }

  replaceMessages(messages: any[]) {
    this.agent.replaceMessages(messages);
  }

  setModel(provider: string, model: string) {
    const newModel = getModel(provider, model);
    this.agent.setModel(newModel);
    this.config.provider = provider;
    this.config.model = model;
  }

  setThinkingLevel(level: any) {
    this.agent.setThinkingLevel(level);
    this.config.thinkingLevel = level;
  }
}
