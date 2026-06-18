import { execFile, spawn } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { finishCommand, getConfig, getSetting, setSetting, startCommand } from "./db";
import type { DashboardSnapshot, HeadroomConfig } from "./types";

const execFileAsync = promisify(execFile);
const dataDir = join(process.cwd(), ".data");
const serviceLog = join(dataDir, "headroom-service.log");
mkdirSync(dataDir, { recursive: true });

async function executable(name: string) {
  try {
    const { stdout } = await execFileAsync("which", [name]);
    return stdout.trim() || null;
  } catch {
    return null;
  }
}

function isPidAlive(pid: number | null) {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function proxyArgs(config: HeadroomConfig) {
  const args = [
    "proxy",
    "--host",
    config.host,
    "--port",
    String(config.port),
    "--workers",
    String(config.workers),
    "--mode",
    config.mode,
    "--backend",
    config.backend,
    "--region",
    config.region,
    "--limit-concurrency",
    String(config.limitConcurrency),
    "--max-connections",
    String(config.maxConnections),
    "--max-keepalive",
    String(config.maxKeepalive),
    "--retry-max-attempts",
    String(config.retryMaxAttempts),
    "--connect-timeout-seconds",
    String(config.connectTimeout),
    "--memory-storage",
    config.memoryStorage,
    "--memory-top-k",
    String(config.memoryTopK),
  ];
  if (config.backend === "anyllm") args.push("--anyllm-provider", config.anyllmProvider);
  if (!config.optimize) args.push("--no-optimize");
  if (!config.cache) args.push("--no-cache");
  if (!config.rateLimit) args.push("--no-rate-limit");
  if (!config.telemetry) args.push("--no-telemetry");
  if (config.memory) args.push("--memory");
  if (config.learn) args.push("--learn");
  if (config.codeAware) args.push("--code-aware");
  if (config.codeGraph) args.push("--code-graph");
  if (!config.ccrInjectTool) args.push("--no-ccr-inject-tool");
  if (!config.ccrMarker) args.push("--no-ccr-marker");
  if (!config.subscriptionTracking) args.push("--no-subscription-tracking");
  if (!config.kompress) args.push("--disable-kompress");
  if (config.interceptToolResults) args.push("--intercept-tool-results");
  if (config.stateless) args.push("--stateless");
  if (config.logMessages) args.push("--log-messages");
  if (config.logFile && !config.stateless) args.push("--log-file", config.logFile);
  if (config.budget > 0) {
    args.push("--budget", String(config.budget), "--budget-period", config.budgetPeriod);
  }
  if (config.anthropicApiUrl) args.push("--anthropic-api-url", config.anthropicApiUrl);
  if (config.openaiApiUrl) args.push("--openai-api-url", config.openaiApiUrl);
  if (config.geminiApiUrl) args.push("--gemini-api-url", config.geminiApiUrl);
  return args;
}

export async function startProxy() {
  const path = await executable("headroom");
  if (!path) throw new Error("Executável headroom não encontrado.");
  const stored = Number(getSetting("service_pid") || 0);
  if (isPidAlive(stored)) return { pid: stored, alreadyRunning: true };
  const logFd = openSync(serviceLog, "a");
  const child = spawn(path, proxyArgs(getConfig()), {
    detached: true,
    stdio: ["ignore", logFd, logFd],
    env: { ...process.env, PYTHONUNBUFFERED: "1" },
  });
  child.unref();
  closeSync(logFd);
  setSetting("service_pid", String(child.pid));
  setSetting("service_started_at", new Date().toISOString());
  return { pid: child.pid, alreadyRunning: false };
}

export async function stopProxy() {
  const pid = Number(getSetting("service_pid") || 0);
  if (!isPidAlive(pid)) {
    setSetting("service_pid", "");
    return { stopped: false };
  }
  process.kill(pid, "SIGTERM");
  setSetting("service_pid", "");
  return { stopped: true };
}

export async function restartProxy() {
  await stopProxy();
  await new Promise((resolve) => setTimeout(resolve, 500));
  return startProxy();
}

async function fetchJson(url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1800);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as Record<string, unknown>;
  } finally {
    clearTimeout(timer);
  }
}

const integrationInfo = [
  ["codex", "Codex", true, "Hooks duráveis e roteamento nativo."],
  ["claude", "Claude Code", true, "Hooks duráveis, proxy e MCP."],
  ["copilot", "GitHub Copilot", true, "OAuth e roteamento compatível."],
  ["aider", "Aider", true, "Alvo persistente suportado pelo instalador."],
  ["cursor", "Cursor", true, "Alvo persistente suportado pelo instalador."],
  ["openclaw", "OpenClaw", true, "Plugin durável nativo."],
  ["opencode", "OpenCode", false, "Compatível por OPENAI_BASE_URL; não há init nativo."],
  ["ollama", "Ollama", false, "Backend anyllm com provider ollama."],
  ["deepseek", "DeepSeek", false, "Backend anyllm/OpenAI-compatible."],
] as const;

export async function snapshot(): Promise<DashboardSnapshot> {
  const config = getConfig();
  const headroomPath = await executable("headroom");
  let version: string | null = null;
  if (headroomPath) {
    try {
      version = (await execFileAsync(headroomPath, ["--version"])).stdout.trim();
    } catch {}
  }
  const pid = Number(getSetting("service_pid") || 0) || null;
  const url = `http://${config.host}:${config.port}`;
  let health = null;
  let stats = null;
  let error = null;
  try {
    health = await fetchJson(`${url}/health`);
    stats = await fetchJson(`${url}/stats`);
  } catch (cause) {
    error = cause instanceof Error ? cause.message : "Proxy indisponível";
  }
  const names = ["codex", "claude", "opencode", "ollama", "docker", "git"];
  const tools = await Promise.all(
    names.map(async (name) => {
      const path = await executable(name);
      return { name, installed: Boolean(path), path };
    }),
  );
  return {
    timestamp: new Date().toISOString(),
    headroom: { installed: Boolean(headroomPath), version, path: headroomPath },
    service: {
      running: Boolean(health),
      managed: isPidAlive(pid),
      pid: isPidAlive(pid) ? pid : null,
      url,
      health,
      stats,
      error,
    },
    tools,
    integrations: integrationInfo.map(([id, name, native, description]) => ({
      id,
      name,
      native,
      installed: Boolean(tools.find((tool) => tool.name === id)?.installed),
      description,
    })),
  };
}

const allowedCommands: Record<string, string[]> = {
  "init-codex": ["init", "-g", "codex"],
  "init-claude": ["init", "-g", "claude"],
  "init-copilot": ["init", "-g", "copilot"],
  "init-openclaw": ["init", "-g", "openclaw"],
  "mcp-install": ["mcp", "install"],
  "mcp-status": ["mcp", "status"],
  "mcp-uninstall": ["mcp", "uninstall"],
  "tools-doctor": ["tools", "doctor"],
  "tools-install": ["tools", "install"],
  "memory-stats": ["memory", "stats"],
  "perf-json": ["perf", "--format", "json"],
  "install-status": ["install", "status"],
};

export async function runAllowedCommand(action: string) {
  const args = allowedCommands[action];
  if (!args) throw new Error("Ação não permitida.");
  const path = await executable("headroom");
  if (!path) throw new Error("Executável headroom não encontrado.");
  const label = `headroom ${args.join(" ")}`;
  const id = startCommand(label);
  try {
    const { stdout, stderr } = await execFileAsync(path, args, {
      timeout: 120_000,
      maxBuffer: 2 * 1024 * 1024,
    });
    const output = [stdout, stderr].filter(Boolean).join("\n");
    finishCommand(id, "success", output);
    return { command: label, output };
  } catch (cause) {
    const error = cause as Error & { stdout?: string; stderr?: string };
    const output = [error.stdout, error.stderr, error.message].filter(Boolean).join("\n");
    finishCommand(id, "error", output);
    throw new Error(output);
  }
}

export function readServiceLogs(lines = 300) {
  if (!existsSync(serviceLog)) return "";
  return readFileSync(serviceLog, "utf8").split("\n").slice(-lines).join("\n");
}
