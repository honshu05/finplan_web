#!/usr/bin/env node
/** A link in a document points to a file that exists. */
import { dirname, join, normalize } from "node:path";
import { files, finish, has, lineOf, read } from "./lib.mjs";

const problems = [];
let n = 0;
for (const f of files().filter((f) => f.endsWith(".md"))) {
  const text = read(f).replace(/```[\s\S]*?```|`[^`\n]*`/g, (s) => s.replace(/[^\n]/g, " "));
  for (const m of text.matchAll(/\]\((?!https?:|mailto:|#|<)([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    n++;
    const target = decodeURIComponent(m[1].split("#")[0]);
    if (target && !has(normalize(join(target.startsWith("/") ? "" : dirname(f), target)))) problems.push(`${f}:${lineOf(text, m.index)} -> ${target}`);
  }
}
finish("verify:docs-links", problems, `${n} link(s)`);
