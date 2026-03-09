import type { WebSocket } from 'ws';
import type { ServerMessage } from './types.js';

export interface Connection {
  ws: WebSocket;
  sessionId: string;
  connectedAt: number;
}

// Public API type
export interface WebSocketManager {
  register: (sessionId: string, ws: WebSocket) => Connection;
  unregister: (sessionId: string, connection: Connection) => void;
  broadcast: (sessionId: string, event: ServerMessage) => void;
  hasConnections: (sessionId: string) => boolean;
  getConnectionCount: (sessionId: string) => number;
  getActiveSessions: () => string[];
  closeAll: () => void;
}

// Factory function
export const createWebSocketManager = (): WebSocketManager => {
  const connections = new Map<string, Set<Connection>>();

  const manager: WebSocketManager = {
    register: (sessionId: string, ws: WebSocket) => {
      if (!connections.has(sessionId)) {
        connections.set(sessionId, new Set());
      }

      const connection: Connection = {
        ws,
        sessionId,
        connectedAt: Date.now(),
      };

      connections.get(sessionId)!.add(connection);

      console.log(
        `Client connected to session ${sessionId}, total connections: ${manager.getConnectionCount(sessionId)}`
      );

      return connection;
    },

    unregister: (sessionId: string, connection: Connection) => {
      const clients = connections.get(sessionId);
      if (clients) {
        clients.delete(connection);

        if (clients.size === 0) {
          connections.delete(sessionId);
        }

        console.log(
          `Client disconnected from session ${sessionId}, remaining connections: ${manager.getConnectionCount(sessionId)}`
        );
      }
    },

    broadcast: (sessionId: string, event: ServerMessage) => {
      const clients = connections.get(sessionId);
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

      deadConnections.forEach((conn) => manager.unregister(sessionId, conn));
    },

    hasConnections: (sessionId: string) => {
      const clients = connections.get(sessionId);
      return clients ? clients.size > 0 : false;
    },

    getConnectionCount: (sessionId: string) => {
      const clients = connections.get(sessionId);
      return clients ? clients.size : 0;
    },

    getActiveSessions: () => {
      return Array.from(connections.keys());
    },

    closeAll: () => {
      for (const [sessionId, clients] of connections) {
        clients.forEach((connection) => {
          if (connection.ws.readyState === 1) {
            connection.ws.close(1000, 'Server shutting down');
          }
        });
      }
      connections.clear();
    },
  };

  return manager;
};
