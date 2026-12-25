/** Sign-in, page list and shared watching for the browser tests. Settings: kit.config.json -> browser. */
import { expect, test as base } from "@playwright/test";
import { readJson } from "../scripts/checks/lib.mjs";

export const cfg = readJson("kit.config.json").browser;
/** [{ role, path }] : public pages, then the pages of each role. */
export const pages = [
  ...cfg.publicPages.map((path) => ({ role: null, path })),
  ...cfg.roles.flatMap((role) => (cfg.pages[role] ?? []).map((path) => ({ role, path }))),
];
for (const role of cfg.roles) if (!cfg.pages[role]?.length) throw new Error(`kit.config.json: browser.pages.${role} is empty`);
if (!pages.length) throw new Error("kit.config.json: browser has no pages to test");

/** One sign-in per role and worker: repeated sign-ins hit the rate limit. Test logins come from the environment. */
export const test = base.extend({
  states: [async ({ browser }, use, info) => {
    const states = {};
    await use(async (role) => {
      if (!role) return undefined;
      if (states[role]) return states[role];
      const key = role.toUpperCase().replace(/\W/g, "_");
      const user = process.env[`E2E_${key}_USER`];
      const password = process.env[`E2E_${key}_PASSWORD`];
      if (!user || !password) throw new Error(`set E2E_${key}_USER and E2E_${key}_PASSWORD (a test login of a local app)`);
      const context = await browser.newContext({ baseURL: info.project.use.baseURL });
      const page = await context.newPage();
      await page.goto(cfg.signIn.path);
      await page.locator(cfg.signIn.user).fill(user);
      await page.locator(cfg.signIn.password).fill(password);
      await page.locator(cfg.signIn.submit).click();
      await page.waitForURL((u) => u.pathname !== cfg.signIn.path, { timeout: 20000 });
      states[role] = await context.storageState({ indexedDB: true });
      await context.close();
      return states[role];
    });
  }, { scope: "worker" }],
  openAs: async ({ browser, states }, use, info) => {
    const contexts = [];
    await use(async (role, options = {}) => {
      const context = await browser.newContext({ baseURL: info.project.use.baseURL, storageState: await states(role), ...options });
      contexts.push(context);
      return context.newPage();
    });
    for (const c of contexts) await c.close();
  },
});
export { expect };

/** Open a page and wait until it has gone quiet. Pages with a live connection still end after `max`. */
export async function open(page, path, max = 10000) {
  let last = Date.now();
  let active = 0;
  const up = () => { active++; last = Date.now(); };
  const down = () => { active = Math.max(0, active - 1); last = Date.now(); };
  page.on("request", up);
  page.on("requestfinished", down);
  page.on("requestfailed", down);
  const response = await page.goto(path);
  const start = Date.now();
  while (Date.now() - start < max && (active > 0 || Date.now() - last < 700)) await page.waitForTimeout(100);
  return response;
}
