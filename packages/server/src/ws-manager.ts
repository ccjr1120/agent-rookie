import type { WebSocket } from 'ws';
import type { ServerMessage } from './types.js';

interface Connection {
  ws: WebSocket;
  sessionId: string;
  connectedAt: number;
}

export class WebSocketManager {
  private connections = new Map<string, Set<Connection>>();

  register(sessionId: string, ws: WebSocket): Connection {
    if (!this.connections.has(sessionId)) {
      this.connections.set(sessionId, new Set());
    }

    const connection: Connection = {
      ws,
      sessionId,
      connectedAt: Date.now(),
    };

    this.connections.get(sessionId)!.add(connection);

    console.log(
      `Client connected to session ${sessionId}, total connections: ${this.getConnectionCount(sessionId)}`
    );

    return connection;
  }

  unregister(sessionId: string, connection: Connection): void {
    const clients = this.connections.get(sessionId);
    if (clients) {
      clients.delete(connection);

      if (clients.size === 0) {
        this.connections.delete(sessionId);
      }

      console.log(
        `Client disconnected from session ${sessionId}, remaining connections: ${this.getConnectionCount(sessionId)}`
      );
    }
  }

  broadcast(sessionId: string, event: ServerMessage): void {
    const clients = this.connections.get(sessionId);
    if (!clients) return;

    const message = JSON.stringify(event);
    const deadConnections: Connection[] = [];

    clients.forEach((connection) => {
      if (connection.ws.readyState === 1) {
        // OPEN
        try {
          connection.ws.send(message);
        } catch (error) {
          console.error('Failed to send message:', error);
          deadConnections.push(connection);
        }
      } else {
        deadConnections.push(connection);
      }
    });

    deadConnections.forEach((conn) => this.unregister(sessionId, conn));
  }

  hasConnections(sessionId: string): boolean {
    const clients = this.connections.get(sessionId);
    return clients ? clients.size > 0 : false;
  }

  getConnectionCount(sessionId: string): number {
    const clients = this.connections.get(sessionId);
    return clients ? clients.size : 0;
  }

  getActiveSessions(): string[] {
    return Array.from(this.connections.keys());
  }

  closeAll(): void {
    for (const [sessionId, clients] of this.connections) {
      clients.forEach((connection) => {
        if (connection.ws.readyState === 1) {
          connection.ws.close(1000, 'Server shutting down');
        }
      });
    }
    this.connections.clear();
  }
}
