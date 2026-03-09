import { randomUUID } from 'crypto';
import type { SessionData, SessionMetadata } from '../types.js';
import { createSessionStorage, type SessionStorage } from './storage.js';
import { configManager } from '../config/settings.js';

// Helper function
const generateDefaultName = (): string => {
  const now = new Date();
  return `会话 ${now.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })}`;
};

// Public API type
export interface SessionManager {
  create: (config?: Partial<SessionData>) => SessionData;
  load: (sessionId: string) => Promise<SessionData>;
  save: (session: SessionData) => Promise<void>;
  list: () => Promise<SessionMetadata[]>;
  delete: (sessionId: string) => Promise<void>;
  getSessionName: (sessionId: string) => Promise<string>;
}

// Factory function
export const createSessionManager = (): SessionManager => {
  const storage = createSessionStorage();

  const manager: SessionManager = {
    create: (config?: Partial<SessionData>) => {
      const session: SessionData = {
        id: randomUUID(),
        name: config?.name || generateDefaultName(),
        messages: [],
        config: config?.config || configManager.get().agent,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      storage.save(session);
      return session;
    },

    load: async (sessionId: string) => {
      const session = storage.load(sessionId);
      if (!session) {
        throw new Error(`Session not found: ${sessionId}`);
      }
      return session;
    },

    save: async (session: SessionData) => {
      session.updatedAt = Date.now();
      storage.save(session);
    },

    list: async () => {
      return storage.list();
    },

    delete: async (sessionId: string) => {
      storage.delete(sessionId);
    },

    getSessionName: async (sessionId: string) => {
      const session = await manager.load(sessionId);
      return session.name;
    },
  };

  return manager;
};
