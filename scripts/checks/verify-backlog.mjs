#!/usr/bin/env node
/** The index and the item files agree; each item leads with what holds it; a release is never what it waits for. */
import { files, finish, has, read } from "./lib.mjs";

const INDEX = "plans/Backlog_pending.md";
const problems = [];
if (!has(INDEX)) finish("verify:backlog", [`${INDEX} is missing`], "");
const rows = new Map();
read(INDEX).split("\n").forEach((line, i) => {
  const m = line.match(/^\|\s*\[([\w.-]+)\]\(items\/([\w.-]+)\.md\)\s*\|(.*)\|\s*$/);
  if (!m) {
    if (/^\|/.test(line) && !/^\|\s*(?:ID|:?-+)/.test(line)) problems.push(`${INDEX}:${i + 1} is not "| [ID](items/ID.md) | Title | Status |"`);
    return;
  }
  if (m[1] !== m[2]) problems.push(`${INDEX}:${i + 1} ${m[1]} links to ${m[2]}`);
  if (rows.has(m[1])) problems.push(`${INDEX}:${i + 1} ${m[1]} is listed twice`);
  if (m[3].split("|").length !== 2) problems.push(`${INDEX}:${i + 1} needs exactly three columns`);
  rows.set(m[1], i + 1);
});
const items = files().filter((f) => /^plans\/items\/[^/]+\.md$/.test(f));
for (const f of items) {
  const id = f.slice(12, -3);
  if (!rows.has(id)) problems.push(`${f} is not in ${INDEX}`);
  if (has(`plans/archive/${id}.md`)) problems.push(`${id} is both pending and archived`);
  const text = read(f);
  const top = text.split(/\n##\s/)[0];
  if (!/^\*\*Status:\*\*\s*\S/m.test(top)) problems.push(`${f}: no **Status:** above the first heading`);
  const held = top.match(/^\*\*Held by:\*\*[ \t]*(.*)$/m);
  if (!held || !held[1].trim()) problems.push(`${f}: no **Held by:** above the first heading (write the gate, or "nothing external")`);
  else if (/\b(?:deploy|deployment|release|go-live)\b/i.test(held[1])) problems.push(`${f}: held by a release. Releasing is not part of done: archive the item`);
}
for (const id of rows.keys()) if (!has(`plans/items/${id}.md`)) problems.push(`${INDEX}: ${id} has no item file`);
finish("verify:backlog", problems, `${items.length} pending item(s)`);
