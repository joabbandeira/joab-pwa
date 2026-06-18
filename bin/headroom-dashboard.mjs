#!/usr/bin/env node

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dataDir = join(root, ".data");
const pidFile = join(dataDir, "dashboard.pid");
const logFile = join(dataDir, "dashboard.log");
const nextBin = join(root, "node_modules", "next", "dist", "bin", "next");
const command = process.argv[2] ?? "start";
const port = 4242;

mkdirSync(dataDir, { recursive: true });

function currentPid() {
  if (!existsSync(pidFile)) return null;
  const pid = Number(readFileSync(pidFile, "utf8"));
  try {
    process.kill(pid, 0);
    return pid;
  } catch (error) {
    if (error?.code === "EPERM") return pid;
    return null;
  }
}

if (command === "status") {
  const pid = currentPid();
  console.log(pid ? `Headroom Console ativo (PID ${pid})` : "Headroom Console parado");
  process.exit(pid ? 0 : 1);
}

if (command === "stop") {
  const pid = currentPid();
  if (!pid) {
    console.log("Headroom Console já está parado.");
    process.exit(0);
  }
  process.kill(pid, "SIGTERM");
  console.log(`Headroom Console encerrado (PID ${pid}).`);
  process.exit(0);
}

if (command !== "start") {
  console.error("Uso: headroom-dashboard [start|stop|status]");
  process.exit(1);
}

const running = currentPid();
if (!running) {
  const log = openSync(logFile, "a");
  const child = spawn(process.execPath, [nextBin, "dev", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: root,
    detached: true,
    stdio: ["ignore", log, log],
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
  });
  child.unref();
  writeFileSync(pidFile, String(child.pid));
  console.log(`Headroom Console iniciado (PID ${child.pid}).`);
} else {
  console.log(`Headroom Console já está ativo (PID ${running}).`);
}

const url = `http://127.0.0.1:${port}`;
console.log(url);
setTimeout(() => {
  const opener =
    process.platform === "darwin"
      ? ["open", [url]]
      : process.platform === "win32"
        ? ["cmd", ["/c", "start", url]]
        : ["xdg-open", [url]];
  spawn(opener[0], opener[1], { detached: true, stdio: "ignore" }).unref();
}, 1200);
