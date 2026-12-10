import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.REFIND_WEB_ORIGIN;
if (!baseURL) throw new Error("Run scripts/test-auth.sh to start the disposable identity stack.");

export default defineConfig({
  testDir: "./e2e",
  testMatch: "auth.spec.ts",
  reporter: "list",
  workers: 1,
  timeout: 120_000,
  use: { ...devices["Desktop Chrome"], channel: "chromium", baseURL, navigationTimeout: 20_000 },
  webServer: {
    command: `npm run start -- --hostname 127.0.0.1 --port ${new URL(baseURL).port}`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
