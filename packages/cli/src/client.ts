import WebSocket from 'ws';
import type { ServerMessage, ClientMessage } from '@agent-rookie/core';

export class ServerClient {
  private ws: WebSocket | null = null;
  private eventHandlers = new Map<string, Set<(event: any) => void>>();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private isConnected = false;
  private connectionPromise: Promise<void> | null = null;

  constructor(
    private serverUrl: string,
    private sessionId: string
  ) {}

  async connect(): Promise<void> {
    if (this.connectionPromise) {
      return this.connectionPromise;
    }

    this.connectionPromise = new Promise((resolve, reject) => {
      const wsUrl = this.serverUrl.replace('http://', 'ws://').replace('https://', 'wss://');
      this.ws = new WebSocket(`${wsUrl}/ws/${this.sessionId}`);

      this.ws.on('open', () => {
        this.isConnected = true;
        this.reconnectAttempts = 0;
        resolve();
      });

      this.ws.on('message', (data) => {
        try {
          const event = JSON.parse(data.toString());
          this.emit(event.type, event);
        } catch (error) {
          console.error('Failed to parse message:', error);
        }
      });

      this.ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        if (!this.isConnected) {
          reject(error);
        }
      });

      this.ws.on('close', () => {
        this.isConnected = false;
        this.connectionPromise = null;
        this.attemptReconnect();
      });
    });

    return this.connectionPromise;
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);

    setTimeout(() => {
      this.connect().catch((error) => {
        console.error('Reconnection failed:', error);
      });
    }, this.reconnectDelay * this.reconnectAttempts);
  }

  async prompt(content: string): Promise<void> {
    if (!this.ws || !this.isConnected) {
      throw new Error('Not connected to server');
    }

    const message: ClientMessage = { type: 'prompt', content };
    this.ws.send(JSON.stringify(message));
  }

  abort(): void {
    if (!this.ws || !this.isConnected) return;

    const message: ClientMessage = { type: 'abort' };
    this.ws.send(JSON.stringify(message));
  }

  on(eventType: string, handler: (event: any) => void): void {
    if (!this.eventHandlers.has(eventType)) {
      this.eventHandlers.set(eventType, new Set());
    }
    this.eventHandlers.get(eventType)!.add(handler);
  }

  off(eventType: string, handler: (event: any) => void): void {
    const handlers = this.eventHandlers.get(eventType);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  private emit(eventType: string, event: any): void {
    const handlers = this.eventHandlers.get(eventType);
    if (handlers) {
      handlers.forEach((handler) => handler(event));
    }
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
    this.connectionPromise = null;
  }

  waitForConnection(): Promise<void> {
    return this.connectionPromise || Promise.resolve();
  }
}
