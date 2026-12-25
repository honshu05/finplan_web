#!/usr/bin/env node
/**
 * One straight line of migrations. A step that drops, renames or tightens is listed with its reason in
 * kit/registers/destructive-migrations.json, because the previous release must still run after it.
 * kind "alembic": revision ids. kind "sql": ordered .sql files (also: each new table turns row security on).
 */
import { config, files, finish, read, readJson } from "./lib.mjs";

const { kind, dir, rowSecurity = true } = config.migrations;
const allowed = readJson("kit/registers/destructive-migrations.json", {});
const problems = [];
const seen = new Set();
const list = files().filter((f) => f.startsWith(dir + "/") && f.endsWith(kind === "sql" ? ".sql" : ".py") && !/__init__/.test(f));
const DROP = /\bdrop_(?:column|table|constraint)\(|\brename_table\(|new_column_name\s*=|nullable\s*=\s*False(?=[^)]*\)\s*$)|\bDROP\s+(?:TABLE|COLUMN|TYPE)\b|\bRENAME\s+(?:TO|COLUMN)\b|\bSET\s+NOT\s+NULL\b/gim;
const risky = (body, id, f) => {
  const code = body.replace(/^\s*(?:#|--).*$/gm, "");
  const hits = [...code.matchAll(DROP)].map((m) => m[0].trim()).filter((h) => !/^nullable/.test(h) || /alter_column/.test(code));
  if (!hits.length) return;
  seen.add(id);
  if (!String(allowed[id] ?? "").trim()) problems.push(`${f}: ${[...new Set(hits)].join(", ")} needs a reason in kit/registers/destructive-migrations.json ("${id}")`);
};
if (kind === "sql") {
  const stamps = new Map();
  const everything = list.map(read).join("\n");
  for (const f of list) {
    const name = f.slice(dir.length + 1);
    const stamp = name.match(/^\d+/)?.[0];
    if (!stamp) problems.push(`${f}: the name must start with its number`);
    else if (stamps.has(stamp)) problems.push(`${f}: ${stamp} is already used by ${stamps.get(stamp)}`);
    stamps.set(stamp, name);
    const text = read(f);
    risky(text, name.replace(/\.sql$/, ""), f);
    if (rowSecurity) for (const m of text.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:"?public"?\.)?"?(\w+)"?/gi))
      if (!new RegExp(`alter\\s+table\\s+(?:only\\s+)?(?:"?public"?\\.)?"?${m[1]}"?\\s+enable\\s+row\\s+level\\s+security`, "i").test(everything)) problems.push(`${f}: table ${m[1]} never turns row level security on`);
  }
} else {
  const byId = new Map();
  for (const f of list) {
    const text = read(f);
    const id = text.match(/^revision\s*(?::[^=]+)?=\s*["']([^"']+)["']/m)?.[1];
    if (!id) { problems.push(`${f}: no revision id`); continue; }
    if (byId.has(id)) problems.push(`${f}: revision ${id} is also ${byId.get(id).f}`);
    const down = text.match(/^down_revision\s*(?::[^=]+)?=\s*(.+)$/m)?.[1] ?? "None";
    const parents = [...down.matchAll(/["']([^"']+)["']/g)].map((m) => m[1]);
    byId.set(id, { f, parents });
    if (parents.length > 1) problems.push(`${f}: joins two lines. Give the newer one the other as its parent instead`);
    if (!/^def downgrade\(/m.test(text)) problems.push(`${f}: no downgrade()`);
    risky(text.split(/^def downgrade\(/m)[0], id, f);
  }
  const parentsUsed = new Set([...byId.values()].flatMap((v) => v.parents));
  for (const [id, v] of byId) for (const p of v.parents) if (!byId.has(p)) problems.push(`${v.f}: parent ${p} of ${id} does not exist`);
  const heads = [...byId.keys()].filter((id) => !parentsUsed.has(id));
  const roots = [...byId].filter(([, v]) => !v.parents.length);
  if (byId.size && heads.length !== 1) problems.push(`${heads.length} heads: ${heads.join(", ")}. Re-point the newer one`);
  if (roots.length > 1) problems.push(`${roots.length} first migrations: ${roots.map(([id]) => id).join(", ")}`);
}
for (const id of Object.keys(allowed)) if (!id.startsWith("//") && !seen.has(id)) problems.push(`destructive-migrations.json lists ${id}, which drops nothing or is gone: remove it`);
finish("verify:migrations", problems, `${list.length} migration(s) in one line`);
