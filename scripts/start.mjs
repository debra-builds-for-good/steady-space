#!/usr/bin/env node
// One command to run Steady Space locally: `npm start`
//
// Installs packages on the first run (or when package-lock.json changes), builds
// the app, then serves the production build on http://localhost:5175 and opens
// your browser. It's the production build on purpose: that's the version with
// the Content Security Policy and offline support, so what you try is what ships.
// Ctrl+C stops it.
//
//   npm start                 install if needed, build, serve, open browser
//   npm start -- --no-open    don't open a browser
//   npm run dev               live-reloading dev server instead (no CSP, no offline)
//   npm test                  unit, component and safety-evaluation tests
//   npm run eval              print the safety evaluation

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import net from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const WIN = process.platform === "win32";
const NPM = WIN ? "npm.cmd" : "npm";
const PORT = Number(process.env.PORT || 5175);
const args = new Set(process.argv.slice(2));

const say = (m) => console.log(`\x1b[1m[steady-space]\x1b[0m ${m}`);
const fail = (m) => { console.error(`\x1b[31m[steady-space] ${m}\x1b[0m`); process.exit(1); };

function run(cmd, cmdArgs) {
  const r = spawnSync(cmd, cmdArgs, { cwd: ROOT, stdio: "inherit", shell: WIN });
  if (r.status !== 0) fail(`Command failed: ${cmd} ${cmdArgs.join(" ")}`);
}

const [major] = process.versions.node.split(".").map(Number);
if (major < 20) fail(`Node 20 or newer is needed (you have ${process.versions.node}). Get it from https://nodejs.org/`);

// Packages: install when missing, or when the lockfile has changed since the last install.
const lock = join(ROOT, "package-lock.json");
const stamp = join(ROOT, "node_modules", ".steady-space-lock");
const lockHash = existsSync(lock) ? createHash("sha256").update(readFileSync(lock)).digest("hex") : "none";
if (!existsSync(join(ROOT, "node_modules", "vite")) || !existsSync(stamp) || readFileSync(stamp, "utf8") !== lockHash) {
  say("Installing packages (first run only)");
  run(NPM, existsSync(lock) ? ["ci", "--no-audit", "--no-fund"] : ["install", "--no-audit", "--no-fund"]);
  writeFileSync(stamp, lockHash);
}

const free = (port) => new Promise((resolve) => {
  const s = net.createServer().once("error", () => resolve(false)).once("listening", () => s.close(() => resolve(true)));
  s.listen(port, "127.0.0.1");
});
if (!(await free(PORT))) fail(`Port ${PORT} is busy. Stop whatever is using it, or run: PORT=5180 npm start`);

say("Building");
run(NPM, ["run", "build", "--silent"]);

say(`Starting on http://localhost:${PORT}  (Ctrl+C to stop)`);
const preview = spawn(NPM, ["exec", "--", "vite", "preview", "--port", String(PORT), "--strictPort", ...(args.has("--no-open") ? [] : ["--open"])],
  { cwd: ROOT, stdio: "inherit", shell: WIN });
const stop = () => { preview.kill("SIGTERM"); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
preview.on("exit", (code) => process.exit(code ?? 0));
