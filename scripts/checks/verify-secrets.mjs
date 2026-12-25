#!/usr/bin/env node
/** No secret in the repository. Prints the place, never the value. `--history` also reads every past commit. */
import { execFileSync } from "node:child_process";
import { ROOT, config, files, finish, read } from "./lib.mjs";

const RULES = [
  ["private key", /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/],
  ["Google service-account key", /"type"\s*:\s*"service_account"/],
  ["AWS key", /\bAKIA[0-9A-Z]{16}\b/],
  ["GitHub token", /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/],
  ["AI provider key", /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{24,}\b/],
  ["payment live key", /\b[rs]k_live_[A-Za-z0-9]{16,}\b/],
  ["Slack token", /\bxox[abprs]-[A-Za-z0-9-]{12,}\b/],
  ["signed token", /\beyJ[A-Za-z0-9_-]{16,}\.eyJ[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}/],
  ["database address with password", /\b(?:postgres(?:ql)?|mysql|mongodb)(?:\+\w+)?:\/\/[^\s:/"'<>${}]+:(?!(?:\$|<|\*|PASS|password|postgres|testpw|ci-only|localdev)[^@\s]*@)[^@\s"'`]+@(?!localhost|127\.0\.0\.1|db[:/]|postgres[:/])[\w.-]+/i],
  ["password in code", /\b(?:password|passwd|secret|api_?key|access_?token|client_secret)\b["']?\s*[:=]\s*["'](?!\s*["'])(?![^"']*(?:<|\[type|\$\{|\{\{|example|changeme|placeholder|dummy|test|your|xxx|\*\*\*))[^"'\s]{10,}["']/i],
];
const FILES = [/(^|\/)\.env(\.(?!example|sample|template)[^/]+)?$/, /\.(pem|p12|pfx|jks|keystore)$/, /(^|\/)id_(rsa|ed25519)$/, /(^|\/)(gcp|cloud)\.env$/];
/** A web client key that ships in the page on purpose is listed in kit.config.json -> secrets.public with a reason. */
const known = config.secrets?.public ?? {};
const problems = [];
const check = (text, place) => text.split("\n").forEach((line, i) => {
  if (/kit-ok\(secret\):\s*\S/.test(line) || Object.keys(known).some((k) => line.includes(k))) return;
  for (const [name, re] of RULES) if (re.test(line)) return void problems.push(`${place(i)} looks like a ${name}`);
});
for (const f of files()) {
  if (FILES.some((r) => r.test(f))) problems.push(`${f} must not be in the repository (add it to .gitignore)`);
  if (/(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|uv\.lock)$|\.(png|jpe?g|webp|gif|pdf|woff2?|ico|mp4|zip|xlsx)$|(^|\/)scripts\/checks\//.test(f)) continue;
  check(read(f), (i) => `${f}:${i + 1}`);
}
if (process.argv.includes("--history")) {
  let commit = "";
  const log = execFileSync("git", ["log", "--all", "-p", "--no-color", "--format=commit %h", "-U0"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 30 });
  for (const line of log.split("\n")) {
    if (line.startsWith("commit ")) commit = line.slice(7);
    else if (line.startsWith("+") && !line.startsWith("+++")) check(line.slice(1), () => `commit ${commit}`);
  }
}
finish("verify:secrets", [...new Set(problems)], `${files().length} files${process.argv.includes("--history") ? " and the whole history" : ""}`);
