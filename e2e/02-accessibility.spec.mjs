import { AxeBuilder } from "@axe-core/playwright";
import { expect, open, pages, test } from "./lib.mjs";
import { readJson } from "../scripts/checks/lib.mjs";

/** Known problems per page and theme; the number may only fall. { "owner /people dark": { "color-contrast": 3 } } */
const known = readJson("kit/baselines/accessibility.json", {});
for (const { role, path } of pages) for (const colorScheme of ["light", "dark"]) test(`${role ?? "signed out"} ${path} ${colorScheme} is accessible`, async ({ openAs }) => {
  const page = await openAs(role, { colorScheme });
  await open(page, path);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const allowed = known[`${role ?? "public"} ${path} ${colorScheme}`] ?? {};
  const now = Object.fromEntries(violations.map((v) => [v.id, v.nodes.length]));
  const worse = violations.filter((v) => v.nodes.length > (allowed[v.id] ?? 0)).map((v) => `${v.id} (${v.nodes.length}): ${v.help} e.g. ${v.nodes[0].target}`);
  const fell = Object.entries(allowed).filter(([id, n]) => (now[id] ?? 0) < n).map(([id, n]) => `${id} fell from ${n} to ${now[id] ?? 0}: lower kit/baselines/accessibility.json`);
  expect([...worse, ...fell]).toEqual([]);
});
