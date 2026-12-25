import { expect, open, pages, test } from "./lib.mjs";

/** One endless animation repaints a whole screen, uses battery and makes text shimmer. */
for (const { role, path } of pages) test(`${role ?? "signed out"} ${path} rests`, async ({ openAs }) => {
  const page = await openAs(role);
  await open(page, path);
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getComputedTiming().iterations === Infinity)
    .map((a) => `${a.animationName ?? "animation"} on ${a.effect.target?.tagName.toLowerCase()}.${a.effect.target?.className}`));
  expect(running).toEqual([]);
});
