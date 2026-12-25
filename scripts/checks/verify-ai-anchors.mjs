#!/usr/bin/env node
/** Every assistant reads the same rules, every spec is listed, and no risky command is pre-allowed. */
import { files, finish, has, read, readJson } from "./lib.mjs";

const ANCHORS = ["CLAUDE.md", "AGENTS.md", "GEMINI.md"];
const problems = [];
const bodies = ANCHORS.map((f) => {
  if (!has(f)) return void problems.push(`${f} is missing`);
  const m = read(f).match(/<!-- rules:start -->([\s\S]*?)<!-- rules:end -->/);
  if (!m) return void problems.push(`${f} has lost its rules:start / rules:end marks`);
  return m[1].trim();
});
bodies.forEach((b, i) => {
  if (b && bodies[0] && b !== bodies[0]) problems.push(`${ANCHORS[i]} differs from CLAUDE.md: copy the rules block across`);
});
for (const f of files().filter((f) => /^specs\/.*\d\d_.*\.md$/.test(f))) if (bodies[0] && !bodies[0].includes(f)) problems.push(`${f} is not listed in the assistant files`);
const RISKY = /deploy(?!.*(?:status|smoke|--dry-run))|git push|git reset|git stash|git clean|git commit|\brm\b|\bsudo\b|firebase|gcloud (?!.*(?:list|describe|read))|psql|\bkill|curl.*\|\s*(?:ba)?sh|^Bash\(\*\)$|^Bash$/i;
for (const f of [".claude/settings.json", ".claude/settings.local.json"]) {
  if (!has(f)) continue;
  for (const rule of readJson(f).permissions?.allow ?? []) if (RISKY.test(rule)) problems.push(`${f} pre-allows "${rule}": the owner approves this each time`);
}
finish("verify:ai-anchors", problems, "assistant files match, every spec is listed, nothing risky is pre-allowed");
