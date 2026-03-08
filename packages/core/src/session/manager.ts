import { randomUUID } from 'crypto';
import type { SessionData, SessionMetadata } from '../types.js';
import { SessionStorage } from './storage.js';
import { configManager } from '../config/settings.js';

export class SessionManager {
  private storage: SessionStorage;

  constructor() {
    this.storage = new SessionStorage();
  }

  create(config?: Partial<SessionData>): SessionData {
    const session: SessionData = {
      id: randomUUID(),
      name: config?.name || this.generateDefaultName(),
      messages: [],
      config: config?.config || configManager.get().agent,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    this.storage.save(session);
    return session;
  }

  async load(sessionId: string): Promise<SessionData> {
    const session = this.storage.load(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }
    return session;
  }

  async save(session: SessionData): Promise<void> {
    session.updatedAt = Date.now();
    this.storage.save(session);
  }

  async list(): Promise<SessionMetadata[]> {
    return this.storage.list();
  }

  async delete(sessionId: string): Promise<void> {
    this.storage.delete(sessionId);
  }

  async getSessionName(sessionId: string): Promise<string> {
    const session = await this.load(sessionId);
    return session.name;
  }

  private generateDefaultName(): string {
    const now = new Date();
    return `会话 ${now.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  }
}
