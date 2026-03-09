#!/usr/bin/env bun

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { serve } from '@hono/node-server';
import { createNodeWebSocket } from '@hono/node-ws';
import { createAgentManager } from './agent-manager.js';
import { createWebSocketManager } from './ws-manager.js';
import type { ClientMessage, ServerMessage } from './types.js';
import pino from 'pino';
import { createConfigManager } from '@agent-rookie/core';

const logger = pino({
  level: 'info',
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
    },
  },
});

const app = new Hono();
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });

const agentManager = createAgentManager();
const wsManager = createWebSocketManager();
const configManager = createConfigManager();

app.use('/*', cors());

app.get('/api/health', (c) => {
  return c.json({ status: 'ok', timestamp: Date.now() });
});

app.get('/api/sessions', async (c) => {
  try {
    const sessions = await agentManager.getSessionManager().list();
    return c.json(sessions);
  } catch (error: any) {
    logger.error('Failed to list sessions:', error);
    return c.json({ error: error.message }, 500);
  }
});

app.post('/api/sessions', async (c) => {
  try {
    const body = await c.req.json();
    const session = agentManager.getSessionManager().create(body);
    return c.json(session);
  } catch (error: any) {
    logger.error('Failed to create session:', error);
    return c.json({ error: error.message }, 500);
  }
});

app.get('/api/models', async (c) => {
  try {
    const config = configManager.get();
    return c.json({
      current: {
        provider: config.agent.provider,
        model: config.agent.model,
      },
    });
  } catch (error: any) {
    logger.error('Failed to get models:', error);
    return c.json({ error: error.message }, 500);
  }
});

app.get(
  '/ws/:sessionId',
  upgradeWebSocket((c) => {
    const sessionId = c.req.param('sessionId');
    let connection: any = null;

    return {
      onOpen: async (evt, ws) => {
        connection = wsManager.register(sessionId, ws.raw);
        logger.info(`WebSocket opened for session ${sessionId}`);

        try {
          const agent = await agentManager.getOrCreateAgent(sessionId);

          const connectedMsg: ServerMessage = {
            type: 'connected',
            sessionId,
            config: {
              provider: agent.state.model.provider,
              model: agent.state.model.id,
              thinkingLevel: agent.state.thinkingLevel,
              enabledTools: agent.state.tools.map((t) => t.name),
            },
          };

          ws.send(JSON.stringify(connectedMsg));
        } catch (error: any) {
          logger.error('Failed to initialize agent:', error);
          const errorMsg: ServerMessage = {
            type: 'error',
            error: error.message,
          };
          ws.send(JSON.stringify(errorMsg));
        }
      },

      onMessage: async (evt, ws) => {
        try {
          const data: ClientMessage = JSON.parse(evt.data as string);
          const agent = await agentManager.getOrCreateAgent(sessionId);

          agent.subscribe((event) => {
            wsManager.broadcast(sessionId, event);
          });

          if (data.type === 'prompt') {
            await agent.prompt(data.content, data.images);
            await agentManager.saveSession(sessionId);
          } else if (data.type === 'abort') {
            agent.abort();
          } else if (data.type === 'continue') {
            await agent.agent.continue();
            await agentManager.saveSession(sessionId);
          } else if (data.type === 'set_model') {
            agent.setModel(data.provider, data.model);
          } else if (data.type === 'set_thinking') {
            agent.setThinkingLevel(data.level);
          }
        } catch (error: any) {
          logger.error('WebSocket message error:', error);
          const errorMsg: ServerMessage = {
            type: 'error',
            error: error.message,
          };
          ws.send(JSON.stringify(errorMsg));
        }
      },

      onClose: (evt, ws) => {
        if (connection) {
          wsManager.unregister(sessionId, connection);
        }
        logger.info(`WebSocket closed for session ${sessionId}`);

        setTimeout(() => {
          if (!wsManager.hasConnections(sessionId)) {
            agentManager.cleanup(sessionId);
          }
        }, 60000);
      },

      onError: (evt, ws) => {
        logger.error('WebSocket error:', evt);
      },
    };
  })
);

const port = configManager.get().server.port;

const server = serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    logger.info(`Server running on http://localhost:${info.port}`);
  }
);

process.on('SIGINT', async () => {
  logger.info('Shutting down server...');
  wsManager.closeAll();
  await agentManager.shutdown();
  server.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Shutting down server...');
  wsManager.closeAll();
  await agentManager.shutdown();
  server.close();
  process.exit(0);
});
