import { Type } from '@sinclair/typebox';
import type { AgentTool } from '@mariozechner/pi-agent-core';
import { exec } from 'child_process';
import { promisify } from 'util';
import type { ToolContext } from '../types.js';

const execAsync = promisify(exec);

export const createBashTool = (context: ToolContext): AgentTool => ({
  name: 'bash',
  label: 'Execute Command',
  description: 'Execute a bash command',
  parameters: Type.Object({
    command: Type.String({ description: 'Command to execute' }),
  }),
  execute: async (toolCallId, params: any, signal) => {
    try {
      const { stdout, stderr } = await execAsync(params.command, {
        cwd: context.cwd,
        timeout: 30000,
        signal: context.signal,
      });

      const output = stdout + (stderr ? `\nSTDERR:\n${stderr}` : '');

      return {
        content: [{ type: 'text', text: output || '(no output)' }],
        details: {
          command: params.command,
          exitCode: 0,
        },
      };
    } catch (error: any) {
      throw new Error(`Command failed: ${error.message}`);
    }
  },
});
