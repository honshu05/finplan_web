#!/usr/bin/env node
/** Specs have unique ids; plans cite a spec or say why not; every check is named in the command list of SPEC-11. */
import { files, finish, read, readJson } from "./lib.mjs";

const problems = [];
const ids = new Map();
for (const f of files().filter((f) => /^specs\/.*\.md$/.test(f) && !/README|TEMPLATE/.test(f))) {
  const id = read(f).match(/\*\*Spec Identifier\*\*:\s*`(SPEC-\d+)`/)?.[1];
  if (!id) problems.push(`${f}: no **Spec Identifier**: \`SPEC-NN\` line`);
  else if (ids.has(id)) problems.push(`${f}: ${id} is already used by ${ids.get(id)}`);
  else ids.set(id, f);
}
let plans = 0;
for (const f of files().filter((f) => /^docs\/[^/]*\d{6}_\d{4}_[^/]*\.md$/.test(f))) {
  plans++;
  const text = read(f);
  const cited = [...new Set(text.match(/\bSPEC-\d{2,}\b/g) ?? [])];
  if (!cited.length && !/\bNo spec:\s*\S/i.test(text)) problems.push(`${f}: cites no SPEC-NN and gives no "No spec: <reason>"`);
  for (const c of cited) if (!ids.has(c)) problems.push(`${f}: ${c} does not exist`);
}
const registry = [...ids].find(([id]) => id === "SPEC-11")?.[1];
if (!registry) problems.push("SPEC-11 (delivery and evidence) is missing");
else {
  const text = read(registry);
  for (const name of Object.keys(readJson("package.json").scripts ?? {}).filter((n) => /^(verify|lint|test):/.test(n)))
    if (!new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(text)) problems.push(`${registry}: the command \`${name}\` is not in the list`);
}
finish("verify:specs", problems, `${ids.size} specs, ${plans} dated plan(s)`);
