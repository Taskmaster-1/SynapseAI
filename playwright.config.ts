import { defineConfig } from "@playwright/test";

const api = "http://127.0.0.1:8799";
const baseURL = "http://127.0.0.1:3117";

export default defineConfig({
  testDir: "./apps/server/e2e",
  testMatch: "**/*.e2e.ts",
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: "line",
  use: { baseURL, locale: "en-US", timezoneId: "UTC", screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 940 } } },
    {
      name: "phone",
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        colorScheme: "dark",
        reducedMotion: "reduce",
      },
    },
  ],
  webServer: [
    { command: "bun apps/server/e2e/server.ts", url: `${api}/api/health` },
    {
      command: "cd apps/web && node_modules/.bin/next dev --hostname 127.0.0.1 --port 3117",
      env: { API_URL: api, NEXT_TELEMETRY_DISABLED: "1" },
      url: `${baseURL}/sign-up`,
      timeout: 120_000,
    },
  ],
});
