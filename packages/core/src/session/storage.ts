import { existsSync, readFileSync, writeFileSync, appendFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import type { SessionData, SessionMetadata } from '../types.js';
import { configManager } from '../config/settings.js';

// Helper functions
const getSessionPath = (sessionDir: string, sessionId: string): string => {
  return join(sessionDir, `${sessionId}.jsonl`);
};

const getCreatedAt = (sessionDir: string, sessionId: string): number => {
  const filePath = getSessionPath(sessionDir, sessionId);
  if (existsSync(filePath)) {
    const stats = statSync(filePath);
    return stats.birthtimeMs;
  }
  return Date.now();
};

const getSessionName = (sessionDir: string, sessionId: string): string => {
  const date = new Date(getCreatedAt(sessionDir, sessionId));
  return `会话 ${date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })}`;
};

// Public API type
export interface SessionStorage {
  save: (session: SessionData) => void;
  appendMessage: (sessionId: string, message: any) => void;
  load: (sessionId: string) => SessionData | null;
  list: () => SessionMetadata[];
  delete: (sessionId: string) => void;
}

// Factory function
export const createSessionStorage = (): SessionStorage => {
  const sessionDir = configManager.get().session.dir;

  const storage: SessionStorage = {
    save: (session: SessionData) => {
      const filePath = getSessionPath(sessionDir, session.id);
      const lines = session.messages.map((msg) => JSON.stringify(msg));
      writeFileSync(filePath, lines.join('\n') + '\n');
    },

    appendMessage: (sessionId: string, message: any) => {
      const filePath = getSessionPath(sessionDir, sessionId);
      appendFileSync(filePath, JSON.stringify(message) + '\n');
    },

    load: (sessionId: string) => {
      const filePath = getSessionPath(sessionDir, sessionId);

      if (!existsSync(filePath)) {
        return null;
      }

      try {
        const content = readFileSync(filePath, 'utf-8');
        const lines = content
          .trim()
          .split('\n')
          .filter((line) => line.trim());
        const messages = lines.map((line) => JSON.parse(line));

        return {
          id: sessionId,
          name: getSessionName(sessionDir, sessionId),
          messages,
          config: configManager.get().agent,
          createdAt: getCreatedAt(sessionDir, sessionId),
          updatedAt: Date.now(),
        };
      } catch (error) {
        console.error(`Failed to load session ${sessionId}:`, error);
        return null;
      }
    },

    list: () => {
      if (!existsSync(sessionDir)) {
        return [];
      }

      const files = readdirSync(sessionDir).filter((f) => f.endsWith('.jsonl'));

      return files
        .map((file) => {
          const sessionId = file.replace('.jsonl', '');
          const session = storage.load(sessionId);

          return {
            id: sessionId,
            name: session?.name || sessionId,
            messageCount: session?.messages.length || 0,
            createdAt: session?.createdAt || 0,
            updatedAt: session?.updatedAt || 0,
          };
        })
        .sort((a, b) => b.updatedAt - a.updatedAt);
    },

    delete: (sessionId: string) => {
      const filePath = getSessionPath(sessionDir, sessionId);
      if (existsSync(filePath)) {
        // TODO: Move to trash instead of deleting
      }
    },
  };

  return storage;
};
