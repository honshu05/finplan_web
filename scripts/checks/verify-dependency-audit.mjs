#!/usr/bin/env node
/** Known vulnerabilities are fixed, or stand in kit/registers/dependency-exceptions.json with a reason and an end date. Needs the network. */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT, config, finish, readJson } from "./lib.mjs";

const today = new Date().toISOString().slice(0, 10);
const exc = readJson("kit/registers/dependency-exceptions.json", {});
const problems = [];
const found = [];
for (const dir of config.audit.npm ?? []) {
  const res = spawnSync("npm", ["audit", "--omit=dev", "--json", "--package-lock-only"], { cwd: join(ROOT, dir), encoding: "utf8", maxBuffer: 1 << 28 });
  try {
    const data = JSON.parse(res.stdout);
    if (data.error || data.message) throw new Error(data.error?.summary ?? data.message);
    for (const [name, v] of Object.entries(data.vulnerabilities ?? {})) found.push([`npm:${dir}:${name}`, v.severity]);
  } catch (e) { problems.push(`npm audit did not run in ${dir}: ${e.message}`); }
}
for (const file of config.audit.python ?? []) {
  const dir = join(ROOT, file, "..");
  const py = join(dir, ".venv/bin/python");
  if (!existsSync(py)) { problems.push(`${file}: .venv with pip-audit is missing beside it`); continue; }
  const res = spawnSync(py, ["-m", "pip_audit", "-r", join(ROOT, file), "-f", "json", "--progress-spinner", "off"], { cwd: dir, encoding: "utf8", maxBuffer: 1 << 28 });
  try { for (const d of JSON.parse(res.stdout).dependencies ?? []) for (const v of d.vulns ?? []) found.push([`pip:${d.name}:${v.id}`, d.version]); }
  catch { problems.push(`pip-audit did not run for ${file}: ${res.stderr.trim().split("\n").pop()}`); }
}
for (const [key, note] of found) {
  const e = exc[key];
  if (!e) problems.push(`${key} (${note}): update it, or add a reason and an end date`);
  else if (!e.reason || !e.expires || e.expires < today) problems.push(`${key}: the exception has no reason or ended on ${e.expires}`);
}
if (!problems.some((p) => /did not run|missing/.test(p))) for (const key of Object.keys(exc)) if (!key.startsWith("//") && !found.some(([k]) => k === key)) problems.push(`${key} is no longer needed: remove the exception`);
finish("verify:dependency-audit", problems, `no open vulnerability (${found.length} reviewed)`);
