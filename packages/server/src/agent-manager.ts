import { RookieAgent, SessionManager, type SessionData } from '@agent-rookie/core';

interface AgentInstance {
  agent: RookieAgent;
  sessionId: string;
  lastActivity: number;
}

export class AgentManager {
  private agents = new Map<string, AgentInstance>();
  private sessionManager: SessionManager;
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    this.sessionManager = new SessionManager();

    this.cleanupInterval = setInterval(() => {
      this.cleanupInactiveAgents();
    }, 60000);
  }

  async getOrCreateAgent(sessionId: string): Promise<RookieAgent> {
    let instance = this.agents.get(sessionId);

    if (!instance) {
      const session = await this.sessionManager.load(sessionId);

      const agent = new RookieAgent(session.config);
      agent.replaceMessages(session.messages);

      instance = {
        agent,
        sessionId,
        lastActivity: Date.now(),
      };

      this.agents.set(sessionId, instance);
    }

    instance.lastActivity = Date.now();

    return instance.agent;
  }

  async saveSession(sessionId: string): Promise<void> {
    const instance = this.agents.get(sessionId);
    if (!instance) return;

    const session: SessionData = {
      id: sessionId,
      name: await this.sessionManager.getSessionName(sessionId),
      messages: instance.agent.state.messages,
      config: {
        provider: instance.agent.state.model.provider,
        model: instance.agent.state.model.id,
        systemPrompt: instance.agent.state.systemPrompt,
        thinkingLevel: instance.agent.state.thinkingLevel,
        enabledTools: instance.agent.state.tools.map((t) => t.name),
      },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await this.sessionManager.save(session);
  }

  async cleanup(sessionId: string): Promise<void> {
    const instance = this.agents.get(sessionId);
    if (!instance) return;

    await this.saveSession(sessionId);

    instance.agent.abort();

    this.agents.delete(sessionId);
  }

  private cleanupInactiveAgents(): void {
    const now = Date.now();
    const timeout = 5 * 60 * 1000;

    for (const [sessionId, instance] of this.agents.entries()) {
      if (now - instance.lastActivity > timeout) {
        console.log(`Cleaning up inactive session: ${sessionId}`);
        this.cleanup(sessionId);
      }
    }
  }

  async shutdown(): Promise<void> {
    clearInterval(this.cleanupInterval);

    const savePromises = Array.from(this.agents.keys()).map((sessionId) =>
      this.saveSession(sessionId)
    );
    await Promise.all(savePromises);

    for (const [sessionId] of this.agents) {
      await this.cleanup(sessionId);
    }
  }

  getSessionManager(): SessionManager {
    return this.sessionManager;
  }
}
