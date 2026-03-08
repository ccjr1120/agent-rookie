import { spawn, type ChildProcess } from 'child_process';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export class ServerLauncher {
  private serverProcess: ChildProcess | null = null;
  private serverUrl: string;
  private serverPort: number;

  constructor(serverUrl: string = 'http://localhost:17235') {
    this.serverUrl = serverUrl;
    const url = new URL(serverUrl);
    this.serverPort = url.port ? parseInt(url.port) : 17235;
  }

  async isServerRunning(): Promise<boolean> {
    try {
      const response = await fetch(`${this.serverUrl}/api/health`, {
        signal: AbortSignal.timeout(2000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async startServer(): Promise<void> {
    const serverPath = this.findServerPath();
    if (!serverPath) {
      throw new Error('Cannot find server package. Please ensure it is properly installed.');
    }

    console.log('Starting server...');

    this.serverProcess = spawn('bun', ['run', 'start'], {
      cwd: serverPath,
      stdio: 'pipe',
      detached: false,
      env: {
        ...process.env,
        PORT: this.serverPort.toString(),
      },
    });

    await this.waitForServer();

    console.log(`Server started: ${this.serverUrl}`);
  }

  private async waitForServer(maxAttempts = 30): Promise<void> {
    for (let i = 0; i < maxAttempts; i++) {
      if (await this.isServerRunning()) {
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    throw new Error('Server startup timeout');
  }

  private findServerPath(): string | null {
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
  }

  stopServer(): void {
    if (this.serverProcess) {
      this.serverProcess.kill();
      this.serverProcess = null;
    }
  }
}
