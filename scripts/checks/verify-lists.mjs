#!/usr/bin/env node
/**
 * Every place that draws rows from an array is in kit/registers/lists.json as paged, bounded (why) or owed (why).
 * `--list` prints the places. `--adopt` registers today's lists of an existing app as owed.
 */
import { finish, has, read, readJson, webFiles, writeJson } from "./lib.mjs";

const REG = "kit/registers/lists.json";
const SITE = /([A-Za-z_][\w.?]*)\s*(?:\)\s*)?\??\.map\(\s*(?:\(?[\w{}[\], ]*\)?)\s*(?::\s*\w+\s*)?=>\s*(?:\{(?:(?!\.map\()[\s\S]){0,400}?return\s*)?\(?\s*<(?:tr|li)\b/g;
const PAGES = /usePagedList|PagedRows|PaginationBar|Load more|loadMore/;
const found = new Map();
for (const f of webFiles().filter((f) => /\.[jt]sx$/.test(f))) for (const m of read(f).matchAll(SITE)) found.set(`${f}::${m[1]}`, PAGES.test(read(f)));
if (process.argv.includes("--list")) {
  console.log([...found.keys()].sort().join("\n"));
  process.exit(0);
}
if (process.argv.includes("--adopt")) {
  if (has(REG) && Object.keys(readJson(REG).lists).length) finish("verify:lists", [`${REG} already has entries`], "");
  const lists = Object.fromEntries([...found].sort().map(([k, pages]) => [k, pages ? { status: "paged" } : { status: "owed", why: "existed before the kit; not looked at yet" }]));
  writeJson(REG, { owedCeiling: Object.values(lists).filter((l) => l.status === "owed").length, lists });
  console.log(`verify:lists: ${found.size} lists registered`);
  process.exit(0);
}
const { lists = {}, owedCeiling = 0 } = readJson(REG, {});
const problems = [];
for (const [key, canPage] of found) {
  const e = lists[key];
  if (!e) problems.push(`${key} is a new list: page it and register it, or say why it cannot grow`);
  else if (!["paged", "bounded", "owed"].includes(e.status)) problems.push(`${key}: unknown status "${e.status}"`);
  else if (e.status === "paged" && !canPage) problems.push(`${key} says paged, but its file has no paging`);
  else if (e.status !== "paged" && !e.why) problems.push(`${key}: "${e.status}" needs a "why"`);
}
for (const key of Object.keys(lists)) if (!found.has(key)) problems.push(`${key} is registered but gone: remove it`);
const owed = Object.values(lists).filter((e) => e.status === "owed").length;
if (owed !== owedCeiling) problems.push(owed > owedCeiling ? `owed lists rose to ${owed} (ceiling ${owedCeiling})` : `owed lists fell to ${owed}: lower owedCeiling`);
finish("verify:lists", problems, `${found.size} list(s), ${owed} still to page`);
