import {
  existsSync,
  readFileSync,
  writeFileSync,
  appendFileSync,
  readdirSync,
  statSync,
} from 'fs';
import { join } from 'path';
import type { SessionData, SessionMetadata } from '../types.js';
import { configManager } from '../config/settings.js';

export class SessionStorage {
  private sessionDir: string;

  constructor() {
    this.sessionDir = configManager.get().session.dir;
  }

  save(session: SessionData): void {
    const filePath = this.getSessionPath(session.id);
    const lines = session.messages.map((msg) => JSON.stringify(msg));
    writeFileSync(filePath, lines.join('\n') + '\n');
  }

  appendMessage(sessionId: string, message: any): void {
    const filePath = this.getSessionPath(sessionId);
    appendFileSync(filePath, JSON.stringify(message) + '\n');
  }

  load(sessionId: string): SessionData | null {
    const filePath = this.getSessionPath(sessionId);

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
        name: this.getSessionName(sessionId),
        messages,
        config: configManager.get().agent,
        createdAt: this.getCreatedAt(sessionId),
        updatedAt: Date.now(),
      };
    } catch (error) {
      console.error(`Failed to load session ${sessionId}:`, error);
      return null;
    }
  }

  list(): SessionMetadata[] {
    if (!existsSync(this.sessionDir)) {
      return [];
    }

    const files = readdirSync(this.sessionDir).filter((f) => f.endsWith('.jsonl'));

    return files
      .map((file) => {
        const sessionId = file.replace('.jsonl', '');
        const session = this.load(sessionId);

        return {
          id: sessionId,
          name: session?.name || sessionId,
          messageCount: session?.messages.length || 0,
          createdAt: session?.createdAt || 0,
          updatedAt: session?.updatedAt || 0,
        };
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  delete(sessionId: string): void {
    const filePath = this.getSessionPath(sessionId);
    if (existsSync(filePath)) {
      // TODO: Move to trash instead of deleting
    }
  }

  private getSessionPath(sessionId: string): string {
    return join(this.sessionDir, `${sessionId}.jsonl`);
  }

  private getSessionName(sessionId: string): string {
    const date = new Date(this.getCreatedAt(sessionId));
    return `会话 ${date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  }

  private getCreatedAt(sessionId: string): number {
    const filePath = this.getSessionPath(sessionId);
    if (existsSync(filePath)) {
      const stats = statSync(filePath);
      return stats.birthtimeMs;
    }
    return Date.now();
  }
}
