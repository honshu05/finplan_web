import { expect, open, pages, test } from "./lib.mjs";

/** Every link inside the app leads somewhere. A single-page app answers 200 to anything, so its "not found" page is read too. */
for (const { role, path } of pages) test(`${role ?? "signed out"} ${path} links work`, async ({ openAs }) => {
  test.setTimeout(120000);
  const page = await openAs(role);
  await open(page, path);
  const here = new URL(page.url());
  const links = await page.locator("a[href]").evaluateAll((all) => [...new Set(all.map((a) => a.href.split("#")[0]))]);
  const own = links.filter((l) => l && new URL(l).origin === here.origin && !/logout|sign-?out|\.(pdf|xlsx|csv|zip|ics)$/i.test(l));
  const problems = [];
  for (const link of own) {
    const tab = await page.context().newPage();
    const r = await open(tab, link, 6000);
    const heading = (await tab.locator("h1, h2, [role=heading]").allInnerTexts()).join(" ");
    if (r && r.status() >= 400) problems.push(`${link}: ${r.status()}`);
    else if (/not found|\b404\b|something went wrong/i.test(heading)) problems.push(`${link}: "${heading.slice(0, 60)}"`);
    await tab.close();
  }
  expect(problems).toEqual([]);
});
