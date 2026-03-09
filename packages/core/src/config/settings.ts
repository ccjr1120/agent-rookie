import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';
import type { AppConfig } from '../types.js';

const CONFIG_DIR = join(homedir(), '.agent-rookie');
const CONFIG_FILE = join(CONFIG_DIR, 'config.json');

const DEFAULT_CONFIG: AppConfig = {
  version: '1.0',
  server: {
    url: 'http://localhost:17235',
    port: 17235,
    autoStart: true,
  },
  agent: {
    provider: 'anthropic',
    model: 'claude-sonnet-4-5-20250929',
    systemPrompt: 'You are a helpful AI assistant.',
    thinkingLevel: 'off',
    temperature: 0.7,
    maxTokens: 4096,
    enabledTools: ['read', 'write', 'bash'],
    baseUrl: undefined, // 可选的自定义 API 端点
  },
  apiKeys: {},
  session: {
    dir: join(CONFIG_DIR, 'sessions'),
    autoSave: true,
    saveInterval: 30000,
  },
  cli: {
    theme: 'dark',
    editor: {
      multiline: true,
      autocomplete: true,
    },
  },
  web: {
    theme: 'dark',
    port: 17235,
  },
};

// Helper functions
const ensureConfigDir = (): void => {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true });
  }

  const logsDir = join(CONFIG_DIR, 'logs');
  if (!existsSync(logsDir)) {
    mkdirSync(logsDir, { recursive: true });
  }

  const sessionsDir = join(CONFIG_DIR, 'sessions');
  if (!existsSync(sessionsDir)) {
    mkdirSync(sessionsDir, { recursive: true });
  }
};

const saveConfigToFile = (config: AppConfig): void => {
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
};

const loadConfigFromFile = (): AppConfig => {
  if (!existsSync(CONFIG_FILE)) {
    saveConfigToFile(DEFAULT_CONFIG);
    return DEFAULT_CONFIG;
  }

  try {
    const data = readFileSync(CONFIG_FILE, 'utf-8');
    return { ...DEFAULT_CONFIG, ...JSON.parse(data) };
  } catch (error) {
    console.error('Failed to load config, using defaults:', error);
    return DEFAULT_CONFIG;
  }
};

// Public API type
export interface ConfigManager {
  get: () => AppConfig;
  set: (updates: Partial<AppConfig>) => void;
  getApiKey: (provider: string) => string | undefined;
  setApiKey: (provider: string, key: string) => void;
}

// Factory function
export const createConfigManager = (): ConfigManager => {
  ensureConfigDir();
  let config = loadConfigFromFile();

  return {
    get: () => config,

    set: (updates: Partial<AppConfig>) => {
      config = { ...config, ...updates };
      saveConfigToFile(config);
    },

    getApiKey: (provider: string) => config.apiKeys[provider],

    setApiKey: (provider: string, key: string) => {
      config.apiKeys[provider] = key;
      saveConfigToFile(config);
    },
  };
};

// Utility function
export const getConfigDir = (): string => CONFIG_DIR;

// Singleton instance
export const configManager = createConfigManager();
