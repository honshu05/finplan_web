#!/usr/bin/env node
/** A relative import points at a module that exists. One dot too many only fails when that line runs. */
import { dirname, join, normalize } from "node:path";
import { existsSync } from "node:fs";
import { ROOT, finish, lineOf, pyFiles, read } from "./lib.mjs";

const problems = [];
let n = 0;
for (const f of pyFiles()) {
  const text = read(f);
  for (const m of text.matchAll(/^[ \t]*from[ \t]+(\.+)([\w.]*)[ \t]+import[ \t]+(\([^)]*\)|[^\n#]+)/gm)) {
    n++;
    const base = normalize(join(dirname(f), ...Array(m[1].length - 1).fill("..")));
    const at = join(base, ...m[2].split(".").filter(Boolean));
    const here = (p) => existsSync(join(ROOT, p + ".py")) || existsSync(join(ROOT, p));
    if (!here(at)) problems.push(`${f}:${lineOf(text, m.index)} ${m[1]}${m[2]} is not there`);
    else if (!m[2]) for (const name of m[3].replace(/[()\n]/g, " ").split(",").map((s) => s.trim().split(/\s+/)[0]).filter((s) => /^\w+$/.test(s)))
      if (!here(join(at, name)) && !(existsSync(join(ROOT, at, "__init__.py")) && new RegExp(`\\b${name}\\b`).test(read(join(at, "__init__.py"))))) problems.push(`${f}:${lineOf(text, m.index)} ${m[1]} has no ${name}`);
  }
}
finish("verify:python-imports", problems, `${n} relative import(s)`);
