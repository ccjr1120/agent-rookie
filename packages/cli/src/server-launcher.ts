import { spawn, type ChildProcess } from 'child_process';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Helper functions
const findServerPath = (): string | null => {
  const possiblePaths = [
    join(__dirname, '../../../server'),
    join(__dirname, '../../node_modules/@agent-rookie/server'),
    join(process.cwd(), 'node_modules/@agent-rookie/server'),
  ];

  for (const path of possiblePaths) {
    if (existsSync(join(path, 'package.json'))) {
      return path;
    }
  }

  return null;
};

const checkServerHealth = async (serverUrl: string): Promise<boolean> => {
  try {
    const response = await fetch(`${serverUrl}/api/health`, {
      signal: AbortSignal.timeout(2000),
    });
    return response.ok;
  } catch {
    return false;
  }
};

const waitForServer = async (serverUrl: string, maxAttempts = 30): Promise<void> => {
  for (let i = 0; i < maxAttempts; i++) {
    if (await checkServerHealth(serverUrl)) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error('Server startup timeout');
};

// Public API type
export interface ServerLauncher {
  isServerRunning: () => Promise<boolean>;
  startServer: () => Promise<void>;
  stopServer: () => void;
}

// Factory function
export const createServerLauncher = (
  serverUrl: string = 'http://localhost:17235'
): ServerLauncher => {
  let serverProcess: ChildProcess | null = null;
  const url = new URL(serverUrl);
  const serverPort = url.port ? parseInt(url.port) : 17235;

  return {
    isServerRunning: async () => {
      return checkServerHealth(serverUrl);
    },

    startServer: async () => {
      const serverPath = findServerPath();
      if (!serverPath) {
        throw new Error('Cannot find server package. Please ensure it is properly installed.');
      }

      console.log('Starting server...');

      serverProcess = spawn('bun', ['run', 'start'], {
        cwd: serverPath,
        stdio: 'pipe',
        detached: false,
        env: {
          ...process.env,
          PORT: serverPort.toString(),
        },
      });

      await waitForServer(serverUrl);

      console.log(`Server started: ${serverUrl}`);
    },

    stopServer: () => {
      if (serverProcess) {
        serverProcess.kill();
        serverProcess = null;
      }
    },
  };
};
