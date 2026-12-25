#!/usr/bin/env node
/** Every FastAPI route has a sign-in or permission gate, or stands in kit/registers/public-routes.json with a reason. */
import { config, finish, pyFiles, read, readJson } from "./lib.mjs";

const gates = config.routes.gates.map((g) => new RegExp(g));
const open = readJson("kit/registers/public-routes.json", {});
const problems = [];
const seen = new Set();
let n = 0;
/** Index just after the bracket that closes the one at `i`. */
const close = (s, i) => {
  let depth = 0;
  let q = null;
  for (; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === "\\") i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'") q = c;
    else if ("([{".includes(c)) depth++;
    else if (")]}".includes(c) && --depth === 0) return i + 1;
  }
  return s.length;
};
for (const f of pyFiles()) {
  const text = read(f).replace(/^\s*#.*$/gm, "");
  const gated = new Set([...text.matchAll(/^(\w+)\s*(?::[^=\n]+)?=\s*(?:APIRouter|FastAPI)\(/gm)].filter((m) => {
    const args = text.slice(m.index, close(text, m.index + m[0].length - 1));
    return /dependencies\s*=/.test(args) && gates.some((g) => g.test(args));
  }).map((m) => m[1]));
  for (const m of text.matchAll(/^@(\w+)\.(get|post|put|patch|delete|websocket)\(\s*(?:path\s*=\s*)?["']([^"']*)["']/gm)) {
    n++;
    const from = m.index;
    const def = text.slice(from).search(/^(?:async\s+)?def\s+\w+\(/m);
    if (def < 0) continue;
    const at = text.indexOf("(", from + def);
    const sig = text.slice(from, close(text, at));
    const key = `${m[2].toUpperCase()} ${m[3]} @ ${f}`;
    if (gated.has(m[1]) || gates.some((g) => g.test(sig))) continue;
    seen.add(key);
    if (!String(open[key] ?? "").trim()) problems.push(`${key} has no gate. Add one, or list it in kit/registers/public-routes.json with the reason`);
  }
}
for (const key of Object.keys(open)) if (!key.startsWith("//") && !seen.has(key)) problems.push(`public-routes.json lists ${key}, which is gated or gone: remove it`);
finish("verify:routes", problems, `${n} route(s), ${seen.size} public on purpose`);
