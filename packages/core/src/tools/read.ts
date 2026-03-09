import { Type } from '@sinclair/typebox';
import type { AgentTool } from '@mariozechner/pi-agent-core';
import { readFileSync, existsSync, statSync } from 'fs';
import { resolve } from 'path';
import type { ToolContext } from '../types.js';

export const createReadTool = (context: ToolContext): AgentTool => ({
  name: 'read',
  label: 'Read File',
  description: 'Read the contents of a file',
  parameters: Type.Object({
    path: Type.String({ description: 'File path to read' }),
  }),
  execute: async (toolCallId, params: any, signal) => {
    const filePath = resolve(context.cwd, params.path);

    if (!existsSync(filePath)) {
      throw new Error(`File not found: ${params.path}`);
    }

    const stats = statSync(filePath);
    if (!stats.isFile()) {
      throw new Error(`Not a file: ${params.path}`);
    }

    const content = readFileSync(filePath, 'utf-8');

    return {
      content: [{ type: 'text', text: content }],
      details: {
        path: params.path,
        size: stats.size,
        lines: content.split('\n').length,
      },
    };
  },
});
