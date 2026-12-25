#!/usr/bin/env node
/** Files stay small enough to read. A file already over the limit may only shrink. --adopt / --update as in patterns. */
import { config, finish, pyFiles, ratchet, read, webFiles } from "./lib.mjs";

const limits = { web: 500, python: 800, ...config.size };
const now = { lines: {} };
for (const [list, max] of [[webFiles(), limits.web], [pyFiles(), limits.python]]) for (const f of list) {
  const n = read(f).split("\n").length;
  if (n > max) now.lines[f] = n;
}
const problems = ratchet("verify:size", "kit/baselines/size.json", now, (_, f, was, n) => `${f} has ${n} lines (${was ? `was ${was}, may only shrink` : "over the limit"}): split it`);
finish("verify:size", problems, `${Object.keys(now.lines).length} file(s) still over the limit`);
