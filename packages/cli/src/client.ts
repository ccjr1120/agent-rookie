import WebSocket from 'ws';
import type { ServerMessage, ClientMessage } from '@agent-rookie/core';

// Public API type
export interface ServerClient {
  connect: () => Promise<void>;
  prompt: (content: string) => Promise<void>;
  abort: () => void;
  on: (eventType: string, handler: (event: any) => void) => void;
  off: (eventType: string, handler: (event: any) => void) => void;
  disconnect: () => void;
  waitForConnection: () => Promise<void>;
}

// Factory function
export const createServerClient = (serverUrl: string, sessionId: string): ServerClient => {
  let ws: WebSocket | null = null;
  const eventHandlers = new Map<string, Set<(event: any) => void>>();
  let reconnectAttempts = 0;
  const maxReconnectAttempts = 5;
  const reconnectDelay = 1000;
  let isConnected = false;
  let connectionPromise: Promise<void> | null = null;

  const emit = (eventType: string, event: any): void => {
    const handlers = eventHandlers.get(eventType);
    if (handlers) {
      handlers.forEach((handler) => handler(event));
    }
  };

  const attemptReconnect = (): void => {
    if (reconnectAttempts >= maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      return;
    }

    reconnectAttempts++;
    console.log(`Attempting to reconnect (${reconnectAttempts}/${maxReconnectAttempts})...`);

    setTimeout(() => {
      client.connect().catch((error) => {
        console.error('Reconnection failed:', error);
      });
    }, reconnectDelay * reconnectAttempts);
  };

  const client: ServerClient = {
    connect: async () => {
      if (connectionPromise) {
        return connectionPromise;
      }

      connectionPromise = new Promise((resolve, reject) => {
        const wsUrl = serverUrl.replace('http://', 'ws://').replace('https://', 'wss://');
        ws = new WebSocket(`${wsUrl}/ws/${sessionId}`);

        ws.on('open', () => {
          isConnected = true;
          reconnectAttempts = 0;
          resolve();
        });

        ws.on('message', (data) => {
          try {
            const event = JSON.parse(data.toString());
            emit(event.type, event);
          } catch (error) {
            console.error('Failed to parse message:', error);
          }
        });

        ws.on('error', (error) => {
          console.error('WebSocket error:', error);
          if (!isConnected) {
            reject(error);
          }
        });

        ws.on('close', () => {
          isConnected = false;
          connectionPromise = null;
          attemptReconnect();
        });
      });

      return connectionPromise;
    },

    prompt: async (content: string) => {
      if (!ws || !isConnected) {
        throw new Error('Not connected to server');
      }

      const message: ClientMessage = { type: 'prompt', content };
      ws.send(JSON.stringify(message));
    },

    abort: () => {
      if (!ws || !isConnected) return;

      const message: ClientMessage = { type: 'abort' };
      ws.send(JSON.stringify(message));
    },

    on: (eventType: string, handler: (event: any) => void) => {
      if (!eventHandlers.has(eventType)) {
        eventHandlers.set(eventType, new Set());
      }
      eventHandlers.get(eventType)!.add(handler);
    },

    off: (eventType: string, handler: (event: any) => void) => {
      const handlers = eventHandlers.get(eventType);
      if (handlers) {
        handlers.delete(handler);
      }
    },

    disconnect: () => {
      if (ws) {
        ws.close();
        ws = null;
      }
      isConnected = false;
      connectionPromise = null;
    },

    waitForConnection: () => {
      return connectionPromise || Promise.resolve();
    },
  };

  return client;
};
