#!/usr/bin/env node
/** The checks are really used: hooks run them, the release script runs them first, each check file has a command. */
import { config, files, finish, has, read, readJson } from "./lib.mjs";

const problems = [];
const scripts = readJson("package.json").scripts ?? {};
if (!/verify-all\.mjs/.test(scripts["verify:all"] ?? "")) problems.push('package.json has no "verify:all"');
for (const f of files().filter((f) => /^scripts\/checks\/verify-[\w-]+\.mjs$/.test(f) && !/verify-all/.test(f)))
  if (!Object.values(scripts).some((s) => s.includes(f))) problems.push(`${f} has no command in package.json, so it never runs`);
for (const [hook, needs] of [[".githooks/pre-commit", "verify:secrets"], [".githooks/pre-push", "verify:all"]]) {
  if (!has(hook)) problems.push(`${hook} is missing`);
  else if (!read(hook).includes(needs)) problems.push(`${hook} no longer runs ${needs}`);
}
const release = config.release?.script;
if (release) {
  if (!has(release)) problems.push(`${release} (kit.config.json -> release.script) is missing`);
  else if (!/verify:all/.test(read(release))) problems.push(`${release} no longer runs verify:all first`);
}
finish("verify:wiring", problems, "hooks, commands and release script are connected");
