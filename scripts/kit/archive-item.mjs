#!/usr/bin/env node
/** node scripts/kit/archive-item.mjs <ID>  - moves a finished item to the archive and its row to the completed list. */
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "../checks/lib.mjs";

const stop = (m) => { console.error(`archive-item: ${m}`); process.exit(1); };
const id = process.argv[2];
if (!id || !/^[\w-][\w.-]*$/.test(id)) stop("usage: archive-item.mjs <ID>");
const p = (...a) => join(ROOT, "plans", ...a);
if (!existsSync(p("items", `${id}.md`))) stop(`plans/items/${id}.md is not there`);
if (existsSync(p("archive", `${id}.md`))) stop(`plans/archive/${id}.md already exists`);
const item = readFileSync(p("items", `${id}.md`), "utf8").replace(/\r\n/g, "\n");
const open = item.split("\n").filter((l) => /^\s*- \[ \]/.test(l));
if (open.length && !process.argv.includes("--with-open-tasks")) stop(`${open.length} task(s) are not ticked:\n${open.join("\n")}\nFinish them, move them to another item, or add --with-open-tasks`);
const note = item.split(/^## Completion note[^\n]*$/m)[1]?.trim() ?? "";
if (!note || /^_.*_$/.test(note)) stop('fill in "Completion note" first: what was proven, what was broken on purpose, what was not tested');
const lines = readFileSync(p("Backlog_pending.md"), "utf8").split("\n");
const at = lines.findIndex((l) => l.startsWith(`| [${id}](`));
if (at < 0) stop(`${id} has no row in Backlog_pending.md`);
const [row] = lines.splice(at, 1);
const done = existsSync(p("Backlog_completed.md")) ? readFileSync(p("Backlog_completed.md"), "utf8") : "# Completed\n\n| ID | Title | Date |\n|---|---|---|\n";
renameSync(p("items", `${id}.md`), p("archive", `${id}.md`));
writeFileSync(p("Backlog_completed.md"), `${done.replace(/\s*$/, "")}\n| [${id}](archive/${id}.md) | ${row.split("|")[2].trim()} | ${new Date().toISOString().slice(0, 10)} |\n`);
writeFileSync(p("Backlog_pending.md"), lines.join("\n"));
console.log(`${id} archived`);
