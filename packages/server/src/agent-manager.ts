import {
  createRookieAgent,
  createSessionManager,
  type RookieAgent,
  type SessionManager,
  type SessionData,
} from '@agent-rookie/core';

interface AgentInstance {
  agent: RookieAgent;
  sessionId: string;
  lastActivity: number;
}

// Public API type
export interface AgentManager {
  getOrCreateAgent: (sessionId: string) => Promise<RookieAgent>;
  saveSession: (sessionId: string) => Promise<void>;
  cleanup: (sessionId: string) => Promise<void>;
  shutdown: () => Promise<void>;
  getSessionManager: () => SessionManager;
}

// Factory function
export const createAgentManager = (): AgentManager => {
  const agents = new Map<string, AgentInstance>();
  const sessionManager = createSessionManager();

  const cleanupInactiveAgents = (): void => {
    const now = Date.now();
    const timeout = 5 * 60 * 1000;

    for (const [sessionId, instance] of agents.entries()) {
      if (now - instance.lastActivity > timeout) {
        console.log(`Cleaning up inactive session: ${sessionId}`);
        manager.cleanup(sessionId);
      }
    }
  };

  const cleanupInterval = setInterval(() => {
    cleanupInactiveAgents();
  }, 60000);

  const manager: AgentManager = {
    getOrCreateAgent: async (sessionId: string) => {
      let instance = agents.get(sessionId);

      if (!instance) {
        const session = await sessionManager.load(sessionId);

        const agent = createRookieAgent(session.config);
        agent.replaceMessages(session.messages);

        instance = {
          agent,
          sessionId,
          lastActivity: Date.now(),
        };

        agents.set(sessionId, instance);
      }

      instance.lastActivity = Date.now();

      return instance.agent;
    },

    saveSession: async (sessionId: string) => {
      const instance = agents.get(sessionId);
      if (!instance) return;

      const session: SessionData = {
        id: sessionId,
        name: await sessionManager.getSessionName(sessionId),
        messages: instance.agent.state.messages,
        config: {
          provider: instance.agent.state.model.provider,
          model: instance.agent.state.model.id,
          systemPrompt: instance.agent.state.systemPrompt,
          thinkingLevel: instance.agent.state.thinkingLevel,
          enabledTools: instance.agent.state.tools.map((t: any) => t.name),
        },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      await sessionManager.save(session);
    },

    cleanup: async (sessionId: string) => {
      const instance = agents.get(sessionId);
      if (!instance) return;

      await manager.saveSession(sessionId);

      instance.agent.abort();

      agents.delete(sessionId);
    },

    shutdown: async () => {
      clearInterval(cleanupInterval);

      const savePromises = Array.from(agents.keys()).map((sessionId) =>
        manager.saveSession(sessionId)
      );
      await Promise.all(savePromises);

      for (const [sessionId] of agents) {
        await manager.cleanup(sessionId);
      }
    },

    getSessionManager: () => sessionManager,
  };

  return manager;
};
