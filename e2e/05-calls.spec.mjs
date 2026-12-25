import { cfg, expect, open, pages, test } from "./lib.mjs";

/** Data requests only (fetch and XHR). browser.callBudget is a number, or { "/path": n, "default": n }. */
const budget = (path) => (typeof cfg.callBudget === "number" ? cfg.callBudget : cfg.callBudget[path] ?? cfg.callBudget.default);
for (const { role, path } of pages) test(`${role ?? "signed out"} ${path} asks once`, async ({ openAs }) => {
  const page = await openAs(role);
  const calls = [];
  page.on("request", (r) => ["fetch", "xhr"].includes(r.resourceType()) && r.method() !== "OPTIONS" && calls.push(`${r.method()} ${r.url()} ${r.postData() ?? ""}`.trim()));
  await open(page, path);
  const repeats = [...new Set(calls.filter((c, i) => calls.indexOf(c) !== i))].filter((c) => !cfg.allowRepeat.some((a) => c.includes(a)));
  console.log(`   ${path}: ${calls.length} request(s), ${repeats.length} repeated`);
  expect(repeats, "asked for more than once").toEqual([]);
  expect(calls.length, `more than the budget:\n${calls.join("\n")}`).toBeLessThanOrEqual(budget(path));
});
