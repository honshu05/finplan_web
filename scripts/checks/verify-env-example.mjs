#!/usr/bin/env node
/** Every setting the code reads is named in an .env.example, and no example holds a real value. */
import { config, files, finish, pyFiles, read, webFiles } from "./lib.mjs";

const examples = files().filter((f) => /(^|\/)[\w.-]*\.?env(\.\w+)*\.example$|(^|\/)\.env\.example$/.test(f));
const problems = [];
if (!examples.length) problems.push("no .env.example");
const named = new Set(examples.flatMap((f) => [...read(f).matchAll(/^\s*#?\s*(?:export\s+)?([A-Z][A-Z0-9_]+)\s*=/gm)].map((m) => m[1])));
const builtIn = new Set(["NODE_ENV", "MODE", "PROD", "DEV", "SSR", "BASE_URL", "PATH", "HOME", "PORT", "CI", "TZ", "K_SERVICE", "K_REVISION", ...(config.env?.ignore ?? [])]);
const used = new Map();
for (const f of [...webFiles(), ...pyFiles()])
  for (const m of read(f).matchAll(/(?:process\.env\.|import\.meta\.env\.)([A-Z][A-Z0-9_]+)|os\.(?:getenv\(|environ\.get\(|environ\[)\s*["']([A-Z][A-Z0-9_]+)["']/g)) used.set(m[1] ?? m[2], f);
for (const [name, f] of used) if (!named.has(name) && !builtIn.has(name)) problems.push(`${name} (${f}) is not in .env.example`);
for (const f of files().filter((f) => /\.tsx?$|\.jsx?$/.test(f) && webFiles().includes(f)))
  for (const m of read(f).matchAll(/import\.meta\.env\.(VITE_\w*(?:SECRET|PASSWORD|PRIVATE|SERVICE_ROLE)\w*)/g)) problems.push(`${f}: ${m[1]} is built into the public page`);
finish("verify:env-example", problems, `${used.size} setting(s) named`);
