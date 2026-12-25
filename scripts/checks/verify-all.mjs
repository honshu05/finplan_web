#!/usr/bin/env node
/**
 * One command before every push and release. Runs every verify:* and lint:* command in package.json, then the project's
 * own commands from kit.config.json -> suites (types, tests, build).
 *   --checks-only  no suites    --offline  leave out what needs the network    --only <name>  one command
 * Anything not run is printed as NOT RUN with the reason. It is never counted as a pass.
 */
import { spawn } from "node:child_process";
import { join } from "node:path";
import { ROOT, config, readJson } from "./lib.mjs";

const args = process.argv.slice(2);
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : null;
const scripts = readJson("package.json").scripts;
const NETWORK = new Set(["verify:dependency-audit", ...(config.network ?? [])]);
const results = [];
const run = (name, cmd, argv, cwd = ROOT) => new Promise((done) => {
  const t = Date.now();
  const child = spawn(cmd, argv, { cwd, stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (out += d));
  child.on("error", (e) => (out += e.message));
  child.on("close", (code) => {
    const ok = code === 0;
    results.push({ name, state: ok ? "pass" : "FAIL" });
    console.log(`${ok ? "pass" : "FAIL"}  ${name}  ${((Date.now() - t) / 1000).toFixed(1)}s${ok ? "" : `\n${out.trim().split("\n").slice(-60).map((l) => `      ${l}`).join("\n")}`}`);
    done();
  });
});
const leave = (name, why) => {
  results.push({ name, state: "not run" });
  console.log(`NOT RUN  ${name}  (${why})`);
};
const names = Object.keys(scripts).filter((n) => /^(verify|lint):/.test(n) && n !== "verify:all");
if (only && !names.includes(only)) {
  console.error(`verify:all: no command ${only}`);
  process.exit(1);
}
for (const [n, why] of Object.entries(config.notApplicable ?? {})) if (!names.includes(n) || !String(why).trim()) {
  results.push({ name: n, state: "FAIL" });
  console.log(`FAIL  notApplicable "${n}": unknown command or no reason`);
}
const waiting = [];
for (const n of names) {
  if (only && n !== only) continue;
  if (config.notApplicable?.[n]) leave(n, config.notApplicable[n]);
  else if (NETWORK.has(n) && args.includes("--offline")) leave(n, "--offline");
  else waiting.push(n);
}
// The checks only read, so four run side by side. Suites share a database and ports: one after the other.
await Promise.all(Array.from({ length: 4 }, async () => { while (waiting.length) { const n = waiting.shift(); await run(n, "npm", ["run", "-s", n]); } }));
if (!only) for (const s of config.suites ?? []) {
  if (args.includes("--checks-only")) leave(s.name, "--checks-only");
  else {
    const missing = (s.needs ?? []).filter((v) => !process.env[v]);
    if (missing.length) {
      results.push({ name: s.name, state: "FAIL" });
      console.log(`FAIL  ${s.name}  set ${missing.join(", ")} on the same line as this command (a throwaway database, never a shared one)`);
    } else await run(s.name, s.run[0], s.run.slice(1), join(ROOT, s.cwd ?? "."));
  }
}
const count = (s) => results.filter((r) => r.state === s).length;
console.log(`\nverify:all: ${count("pass")} passed, ${count("FAIL")} failed, ${count("not run")} not run`);
process.exit(count("FAIL") ? 1 : 0);
