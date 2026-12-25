import { defineConfig } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL;
if (!baseURL) throw new Error("set E2E_BASE_URL to the local app, e.g. http://localhost:4173 (a production build, started by scripts/kit/proc.sh)");
const host = new URL(baseURL).hostname;
if (!/^(localhost|127\.0\.0\.1|\[::1\])$|\.(localhost|test)$/.test(host) && process.env.E2E_ALLOW_REMOTE !== host) throw new Error(`${host} is not this computer. For a test site set E2E_ALLOW_REMOTE=${host}. Never point this at production.`);
export default defineConfig({
  testDir: ".",
  testMatch: /\d\d-.*\.spec\.mjs/,
  outputDir: "../test-results",
  forbidOnly: true,
  retries: 0,
  workers: 2,
  timeout: 45000,
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure", screenshot: "only-on-failure" },
});
