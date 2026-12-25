import { cfg, expect, open, pages, test } from "./lib.mjs";

for (const { role, path } of pages) test(`${role ?? "signed out"} ${path} opens cleanly`, async ({ openAs }) => {
  const page = await openAs(role);
  const problems = [];
  const ignore = (text) => cfg.ignoreConsole.some((i) => text.includes(i));
  page.on("pageerror", (e) => problems.push(`script error: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !ignore(m.text()) && problems.push(`console: ${m.text()}`));
  page.on("response", (r) => r.status() >= 400 && !ignore(r.url()) && problems.push(`${r.status()} ${r.url()}`));
  await open(page, path);
  const text = await page.locator("body").innerText();
  expect(text.trim().length, "the page is empty").toBeGreaterThan(0);
  for (const bad of ["undefined", "NaN", "[object Object]", "Invalid Date", "&amp;", "&nbsp;"]) if (new RegExp(`(^|[^\\w])${bad.replace(/[[\]]/g, "\\$&")}([^\\w]|$)`, "m").test(text)) problems.push(`shows "${bad}"`);
  if (role) expect(new URL(page.url()).pathname, "sent back to sign-in").not.toBe(cfg.signIn.path);
  expect(await page.title(), "no page title").not.toBe("");
  expect(problems).toEqual([]);
});
