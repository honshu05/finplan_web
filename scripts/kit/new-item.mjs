#!/usr/bin/env node
/** node scripts/kit/new-item.mjs "Title" [PREFIX]  - next free number, item file, index row. Fetch first: others file items too. */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { ROOT } from "../checks/lib.mjs";

const [title, prefix = "A"] = process.argv.slice(2);
if (!title?.trim() || /[|\r\n]/.test(title) || !/^[A-Z]+$/.test(prefix)) {
  console.error('usage: node scripts/kit/new-item.mjs "Title without a | sign" [PREFIX]');
  process.exit(1);
}
const git = (...a) => { try { return execFileSync("git", a, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; } };
const names = ["items", "archive"].flatMap((d) => (existsSync(join(ROOT, "plans", d)) ? readdirSync(join(ROOT, "plans", d)) : []));
// Numbers taken on any branch this folder knows about count too.
for (const ref of git("for-each-ref", "--format=%(refname)", "refs/heads", "refs/remotes").split("\n").filter(Boolean)) names.push(...git("ls-tree", "-r", "--name-only", ref, "plans/items", "plans/archive").split("\n").map((f) => f.split("/").pop()));
const max = Math.max(0, ...names.map((n) => Number(n.match(new RegExp(`^${prefix}(\\d+)\\.md$`))?.[1] ?? 0)));
const id = `${prefix}${max + 1}`;
const index = join(ROOT, "plans/Backlog_pending.md");
const text = readFileSync(index, "utf8");
const eol = text.includes("\r\n") ? "\r\n" : "\n";
const template = readFileSync(join(ROOT, "plans/ITEM_TEMPLATE.md"), "utf8");
writeFileSync(join(ROOT, `plans/items/${id}.md`), template.replaceAll("{{ID}}", id).replaceAll("{{TITLE}}", () => title).replaceAll("{{DATE}}", new Date().toISOString().slice(0, 10)), { flag: "wx" });
writeFileSync(index, `${text.replace(/\s*$/, "")}${eol}| [${id}](items/${id}.md) | ${title} | Not started |${eol}`);
console.log(`${id}: plans/items/${id}.md`);
