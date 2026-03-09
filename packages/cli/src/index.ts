#!/usr/bin/env bun

import { Command } from 'commander';
import { createServerLauncher } from './server-launcher.js';
import { createServerClient } from './client.js';
import { createConfigManager } from '@agent-rookie/core';
import chalk from 'chalk';

const program = new Command();

program
  .name('ar')
  .description('Agent Rookie - 简化版 AI Agent')
  .version('0.1.0')
  .option('-s, --server <url>', '服务器地址', 'http://localhost:17235')
  .option('--no-auto-start', '禁用自动启动服务器')
  .option('-c, --continue', '继续上次会话')
  .option('--session <id>', '指定会话 ID')
  .action(async (options) => {
    const configManager = createConfigManager();
    const config = configManager.get();
    const serverUrl = options.server || config.server.url;
    const launcher = createServerLauncher(serverUrl);

    const isRunning = await launcher.isServerRunning();

    if (!isRunning) {
      if (options.autoStart) {
        try {
          await launcher.startServer();
        } catch (error: any) {
          console.error(chalk.red('Failed to start server:'), error.message);
          console.log('\nPlease start the server manually:');
          console.log('  cd packages/server && bun run start');
          process.exit(1);
        }
      } else {
        console.error(
          chalk.red('Server is not running. Please start it first or use --auto-start option.')
        );
        process.exit(1);
      }
    }

    let sessionId = options.session;
    if (!sessionId) {
      if (options.continue) {
        const response = await fetch(`${serverUrl}/api/sessions`);
        const sessions = (await response.json()) as any[];
        if (sessions.length > 0) {
          sessionId = sessions[0].id;
        }
      }

      if (!sessionId) {
        const response = await fetch(`${serverUrl}/api/sessions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        const session = (await response.json()) as any;
        sessionId = session.id;
      }
    }

    const client = createServerClient(serverUrl, sessionId);

    try {
      await client.connect();
      console.log(chalk.green('Connected to server'));
      console.log(chalk.gray(`Session: ${sessionId}`));
      console.log(chalk.gray('Type your message and press Enter to send'));
      console.log(chalk.gray('Press Ctrl+C to exit\n'));

      client.on('connected', (event) => {
        console.log(chalk.blue(`Model: ${event.config.provider}/${event.config.model}`));
        console.log(chalk.blue(`Tools: ${event.config.enabledTools.join(', ')}\n`));
      });

      client.on('message_update', (event) => {
        if (event.assistantMessageEvent.type === 'text_delta') {
          process.stdout.write(event.assistantMessageEvent.delta);
        }
      });

      client.on('message_end', (event) => {
        if (event.message.role === 'assistant') {
          console.log('\n');
        }
      });

      client.on('tool_execution_start', (event) => {
        console.log(chalk.yellow(`\n[Tool: ${event.toolName}]`));
      });

      client.on('tool_execution_end', (event) => {
        console.log(chalk.yellow(`[Tool completed]\n`));
      });

      client.on('error', (event) => {
        console.error(chalk.red(`Error: ${event.error}`));
      });

      const readline = await import('readline');
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        prompt: chalk.green('> '),
      });

      rl.prompt();

      rl.on('line', async (line) => {
        const input = line.trim();
        if (input) {
          try {
            await client.prompt(input);
          } catch (error: any) {
            console.error(chalk.red('Failed to send message:'), error.message);
          }
        }
        rl.prompt();
      });

      rl.on('close', () => {
        console.log(chalk.gray('\nGoodbye!'));
        client.disconnect();
        if (options.autoStart) {
          launcher.stopServer();
        }
        process.exit(0);
      });

      process.on('SIGINT', () => {
        rl.close();
      });
    } catch (error: any) {
      console.error(chalk.red('Failed to connect to server:'), error.message);
      process.exit(1);
    }
  });

program.parse();
