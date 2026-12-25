#!/usr/bin/env node
/** Firebase Hosting sends the safe headers, page files are not cached, and dot-folders such as .well-known deploy. */
import { finish, readJson } from "./lib.mjs";

const cfg = readJson("firebase.json").hosting;
const sites = Array.isArray(cfg) ? cfg : [cfg];
const app = sites.length === 1 ? sites[0] : sites.find((s) => s.target === "app");
const problems = [];
if (!app) finish("verify:hosting-headers", ['no hosting entry with "target": "app"'], "");
const all = new Map();
for (const r of app.headers ?? []) if (r.source === "**") for (const h of r.headers) all.set(h.key.toLowerCase(), h.value);
const need = {
  "x-content-type-options": (v) => /^nosniff$/i.test(v),
  "x-frame-options": (v) => /^(SAMEORIGIN|DENY)$/i.test(v),
  "referrer-policy": (v) => /strict-origin|no-referrer|same-origin/.test(v),
  "permissions-policy": (v) => v.length > 0,
  "strict-transport-security": (v) => Number(/max-age=(\d+)/.exec(v)?.[1] ?? 0) >= 31536000,
};
for (const [key, ok] of Object.entries(need)) {
  if (!all.has(key)) problems.push(`no "**" rule sets ${key}`);
  else if (!ok(all.get(key))) problems.push(`${key} has a weak value: ${all.get(key)}`);
}
const COVERS = { "/": ["/", "**", "!/assets/**"], "/index.html": ["/index.html", "index.html", "**", "!/assets/**"] };
for (const [page, sources] of Object.entries(COVERS)) {
  const values = (app.headers ?? []).filter((r) => sources.includes(r.source)).flatMap((r) => r.headers).filter((h) => /^cache-control$/i.test(h.key));
  if (!values.length || values.some((h) => !/no-cache|no-store/.test(h.value))) problems.push(`"${page}" must be no-cache, or people keep the old release`);
}
for (const s of sites) if ((s.ignore ?? []).includes("**/.*")) problems.push('ignore "**/.*" drops /.well-known/security.txt: list the dot-files by name');
finish("verify:hosting-headers", problems, "safe headers set, pages not cached");
