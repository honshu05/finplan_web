#!/usr/bin/env node
/**
 * Text that must not appear, one rule per entry in patterns.mjs. Counts per file may only fall.
 *   --list <rule>  every place    --adopt  first run in an existing app    --update  write smaller counts
 */
import { RULES, scan } from "./patterns.mjs";
import { config, cssFiles, finish, pyFiles, ratchet, read, shellFiles, testFiles, total, webFiles } from "./lib.mjs";

const SETS = { web: webFiles(), css: cssFiles(), py: pyFiles(), tests: testFiles(), shell: shellFiles() };
const off = config.patterns?.off ?? {};
const homes = config.patterns?.homes ?? {};
const only = process.argv.includes("--list") ? process.argv[process.argv.indexOf("--list") + 1] : null;
const problems = [];
for (const id of [...Object.keys(off), ...Object.keys(homes), ...(only ? [only] : [])]) if (!RULES.some((r) => r.id === id)) problems.push(`unknown rule "${id}"`);
for (const [id, why] of Object.entries(off)) if (!String(why).trim()) problems.push(`rule "${id}" is off without a reason`);

const now = {};
const where = {};
for (const rule of RULES) {
  if (off[rule.id]) continue;
  now[rule.id] = {};
  for (const f of SETS[rule.in]) {
    if (rule.home?.test(f) || (homes[rule.id] ?? []).some((h) => f.includes(h)) || /(^|\/)scripts\/checks\//.test(f)) continue;
    const at = scan(rule, read(f));
    if (at.length) {
      now[rule.id][f] = at.length;
      where[`${rule.id}|${f}`] = at;
    }
  }
}
if (only && !problems.length) {
  for (const [f] of Object.entries(now[only] ?? {})) for (const n of where[`${only}|${f}`]) console.log(`${f}:${n}`);
  process.exit(0);
}
problems.push(...ratchet("verify:patterns", "kit/baselines/patterns.json", now, (rule, f, was, n) => `${f}:${where[`${rule}|${f}`].join(",")} ${rule} (${was} allowed, ${n} found). Use ${RULES.find((r) => r.id === rule).use}.`));
const left = Object.entries(now).map(([r, f]) => [r, total(f)]).filter(([, n]) => n);
finish("verify:patterns", problems, `${Object.keys(now).length} rules over ${Object.values(SETS).flat().length} files${left.length ? `; still to clean: ${left.map(([r, n]) => `${r} ${n}`).join(", ")}` : ""}`);
