import { Type } from '@sinclair/typebox';
import type { AgentTool } from '@mariozechner/pi-agent-core';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import type { ToolContext } from '../types.js';

export const createWriteTool = (context: ToolContext): AgentTool => ({
  name: 'write',
  label: 'Write File',
  description: 'Write content to a file',
  parameters: Type.Object({
    path: Type.String({ description: 'File path to write' }),
    content: Type.String({ description: 'Content to write' }),
  }),
  execute: async (toolCallId, params: any, signal) => {
    const filePath = resolve(context.cwd, params.path);

    const dir = dirname(filePath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }

    writeFileSync(filePath, params.content, 'utf-8');

    return {
      content: [{ type: 'text', text: `Successfully wrote to ${params.path}` }],
      details: {
        path: params.path,
        size: params.content.length,
      },
    };
  },
});
