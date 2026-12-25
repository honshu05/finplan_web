#!/usr/bin/env node
/** Every icon used is loaded. An icon font shows an unlisted name as plain text. */
import { config, finish, read, webFiles } from "./lib.mjs";

const c = config.icons;
const list = read(c.listFile).match(new RegExp(c.listPattern))?.[1];
if (!list) finish("verify:icons", [`${c.listFile}: no icon list found by ${c.listPattern}`], "");
const allowed = new Set(list.split(",").map((s) => s.trim()).filter(Boolean));
const used = new Map();
for (const f of webFiles()) {
  const text = read(f);
  for (const p of c.usePatterns) for (const m of text.matchAll(new RegExp(p, "g"))) if (!used.has(m[1])) used.set(m[1], f);
}
const problems = [...used].filter(([n]) => !allowed.has(n)).map(([n, f]) => `"${n}" (${f}) is not in the list: it shows as text`);
const unused = [...allowed].filter((n) => !used.has(n));
if (unused.length > (c.unusedCeiling ?? 0)) problems.push(`${unused.length} listed icons are not used (ceiling ${c.unusedCeiling ?? 0}): ${unused.join(", ")}`);
finish("verify:icons", problems, `${used.size} icons used, all loaded`);
