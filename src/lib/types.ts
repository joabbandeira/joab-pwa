export type HeadroomConfig = {
  port: number;
  host: string;
  mode: "token" | "cache";
  backend: string;
  anyllmProvider: string;
  region: string;
  workers: number;
  optimize: boolean;
  cache: boolean;
  rateLimit: boolean;
  telemetry: boolean;
  memory: boolean;
  learn: boolean;
  codeAware: boolean;
  codeGraph: boolean;
  ccrInjectTool: boolean;
  ccrMarker: boolean;
  subscriptionTracking: boolean;
  kompress: boolean;
  interceptToolResults: boolean;
  stateless: boolean;
  logMessages: boolean;
  logFile: string;
  budget: number;
  budgetPeriod: "hourly" | "daily" | "monthly";
  memoryStorage: "project" | "user" | "global";
  memoryTopK: number;
  retryMaxAttempts: number;
  connectTimeout: number;
  maxConnections: number;
  maxKeepalive: number;
  limitConcurrency: number;
  anthropicApiUrl: string;
  openaiApiUrl: string;
  geminiApiUrl: string;
};

export type DashboardSnapshot = {
  timestamp: string;
  headroom: {
    installed: boolean;
    version: string | null;
    path: string | null;
  };
  service: {
    running: boolean;
    managed: boolean;
    pid: number | null;
    url: string;
    health: Record<string, unknown> | null;
    stats: Record<string, unknown> | null;
    error: string | null;
  };
  tools: Array<{ name: string; installed: boolean; path: string | null }>;
  integrations: Array<{
    id: string;
    name: string;
    native: boolean;
    installed: boolean;
    description: string;
  }>;
};
