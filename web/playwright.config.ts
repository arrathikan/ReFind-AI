import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3178";

export default defineConfig({
  testDir: "./e2e",
  testIgnore: "**/auth.spec.ts",
  forbidOnly: !!process.env.CI,
  reporter: "list",
  workers: process.env.CI ? 2 : undefined,
  use: { ...devices["Desktop Chrome"], channel: "chromium", baseURL, viewport: { width: 1440, height: 1000 } },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3178",
    url: baseURL,
    reuseExistingServer: false,
    env: { REFIND_API_URL: "http://127.0.0.1:1", REFIND_API_TIMEOUT_MS: "400" },
  },
});
