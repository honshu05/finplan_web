import { expect, open, pages, test } from "./lib.mjs";

for (const { role, path } of pages) for (const width of [320, 390, 768]) test(`${role ?? "signed out"} ${path} fits ${width} px`, async ({ openAs }) => {
  const page = await openAs(role, { viewport: { width, height: 800 }, hasTouch: true, isMobile: true });
  await open(page, path);
  const found = await page.evaluate(() => {
    const out = [];
    const wide = document.documentElement.scrollWidth;
    const view = document.documentElement.clientWidth;
    const name = (e) => `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ""} "${(e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 30)}"`;
    if (wide > view + 1) {
      const worst = [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > view + 1).pop();
      out.push(`scrolls sideways: ${wide} px in ${view} px${worst ? `, see ${name(worst)}` : ""}`);
    }
    for (const e of document.querySelectorAll("button, select, [role=button], input:not([type=hidden])")) {
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      const label = e.closest("label")?.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || s.visibility === "hidden" || s.opacity === "0") continue;
      if ((r.width < 24 || r.height < 24) && !(label && label.width >= 24 && label.height >= 24)) out.push(`too small to tap (${Math.round(r.width)}x${Math.round(r.height)}): ${name(e)}`);
    }
    return out;
  });
  expect(found).toEqual([]);
});
