#!/usr/bin/env node
/** ruff and mypy findings may only fall (kit/baselines/python-static.json). A missing tool fails. --adopt / --update. */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT, config, finish, ratchet } from "./lib.mjs";

const cwd = join(ROOT, config.pythonStatic.cwd);
const target = config.pythonStatic.target;
const py = ["bin/python", "Scripts/python.exe"].map((p) => join(cwd, ".venv", p)).find(existsSync);
if (!py) finish("verify:python-static", [`${config.pythonStatic.cwd}/.venv is missing: create it and install the development requirements`], "");
const run = (...a) => spawnSync(py, ["-m", ...a], { cwd, encoding: "utf8", maxBuffer: 1 << 28 });
const problems = [];
const now = { ruff: {}, mypy: {} };
const ruff = run("ruff", "check", target, "--output-format", "json");
try { const n = JSON.parse(ruff.stdout).length; if (n) now.ruff[target] = n; } catch { problems.push(`ruff did not run: ${ruff.stderr.trim().split("\n").pop()}`); }
const mypy = run("mypy", target);
const m = /Found (\d+) error/.exec(mypy.stdout);
if (m) now.mypy[target] = Number(m[1]);
else if (!/Success/.test(mypy.stdout)) problems.push(`mypy did not run: ${(mypy.stderr || mypy.stdout).trim().split("\n").pop()}`);
if (problems.length) finish("verify:python-static", problems, "");
finish("verify:python-static", ratchet("verify:python-static", "kit/baselines/python-static.json", now, (tool, f, was, n) => `${tool}: ${n} findings (ceiling ${was})`), `ruff ${now.ruff[target] ?? 0}, mypy ${now.mypy[target] ?? 0}`);
