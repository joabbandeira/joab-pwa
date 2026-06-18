import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { HeadroomConfig } from "./types";

const dataDir = join(process.cwd(), ".data");
mkdirSync(dataDir, { recursive: true });
const db = new Database(join(dataDir, "headroom-console.db"));
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS command_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    command TEXT NOT NULL,
    status TEXT NOT NULL,
    output TEXT NOT NULL DEFAULT '',
    started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    finished_at TEXT
  );
`);

export const defaultConfig: HeadroomConfig = {
  port: 8787,
  host: "127.0.0.1",
  mode: "token",
  backend: "anthropic",
  anyllmProvider: "openai",
  region: "us-west-2",
  workers: 1,
  optimize: true,
  cache: true,
  rateLimit: true,
  telemetry: false,
  memory: false,
  learn: false,
  codeAware: false,
  codeGraph: false,
  ccrInjectTool: true,
  ccrMarker: true,
  subscriptionTracking: false,
  kompress: true,
  interceptToolResults: false,
  stateless: false,
  logMessages: false,
  logFile: join(dataDir, "headroom-proxy.jsonl"),
  budget: 0,
  budgetPeriod: "daily",
  memoryStorage: "project",
  memoryTopK: 10,
  retryMaxAttempts: 3,
  connectTimeout: 10,
  maxConnections: 500,
  maxKeepalive: 100,
  limitConcurrency: 1000,
  anthropicApiUrl: "",
  openaiApiUrl: "",
  geminiApiUrl: "",
};

export function getConfig(): HeadroomConfig {
  const row = db.prepare("SELECT value FROM settings WHERE key = ?").get("config") as
    | { value: string }
    | undefined;
  if (!row) return defaultConfig;
  return { ...defaultConfig, ...JSON.parse(row.value) };
}

export function saveConfig(config: HeadroomConfig) {
  db.prepare(`
    INSERT INTO settings (key, value, updated_at) VALUES ('config', ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
  `).run(JSON.stringify(config));
}

export function getSetting(key: string) {
  return (
    db.prepare("SELECT value FROM settings WHERE key = ?").get(key) as
      | { value: string }
      | undefined
  )?.value;
}

export function setSetting(key: string, value: string) {
  db.prepare(`
    INSERT INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
  `).run(key, value);
}

export function startCommand(command: string) {
  return Number(
    db
      .prepare("INSERT INTO command_runs (command, status) VALUES (?, 'running')")
      .run(command).lastInsertRowid,
  );
}

export function finishCommand(id: number, status: string, output: string) {
  db.prepare(`
    UPDATE command_runs SET status = ?, output = ?, finished_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(status, output.slice(-100_000), id);
}

export function recentCommands(limit = 30) {
  return db
    .prepare("SELECT * FROM command_runs ORDER BY id DESC LIMIT ?")
    .all(limit);
}
