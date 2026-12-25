#!/usr/bin/env node
/** A changed file keeps the line endings it had. A silent conversion hides the real change in a huge diff. */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, finish } from "./lib.mjs";

const git = (...a) => execFileSync("git", a, { cwd: ROOT, maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] });
const kind = (b) => {
  if (b.includes(0)) return "binary";
  const s = b.toString("latin1");
  const crlf = (s.match(/\r\n/g) ?? []).length;
  const lf = (s.match(/\n/g) ?? []).length - crlf;
  return crlf && lf ? "mixed" : crlf ? "CRLF" : lf ? "LF" : "none";
};
const problems = [];
let changed = [];
try {
  git("rev-parse", "HEAD");
  changed = git("diff", "--name-only", "-z", "--diff-filter=M", "HEAD").toString().split("\0").filter(Boolean);
} catch {
  finish("verify:line-endings", [], "no commit yet, nothing to compare");
  process.exit(0);
}
const prefix = git("rev-parse", "--show-toplevel").toString().trim();
for (const f of changed) {
  const path = join(prefix, f);
  if (!existsSync(path)) continue;
  const was = kind(git("show", `HEAD:${f}`));
  const is = kind(readFileSync(path));
  if (was !== is && was !== "none" && is !== "none") problems.push(`${f}: was ${was}, is now ${is}. Restore it and change only the lines you mean.`);
}
finish("verify:line-endings", problems, `${changed.length} changed file(s) kept their line endings`);
