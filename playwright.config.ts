import { loadEnvConfig } from "@next/env";
import { defineConfig, devices } from "@playwright/test";
import { testCronSecret } from "./tests/e2e/cron-fixture";

loadEnvConfig(process.cwd(), true);

const databaseUrl = process.env.E2E_DATABASE_URL;
if (!databaseUrl) throw new Error("Set E2E_DATABASE_URL to a dedicated test database.");
const port = Number(process.env.E2E_PORT ?? 3100);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Invalid E2E_PORT.");
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  workers: 1,
  use: {
    baseURL,
    trace: "retain-on-failure",
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" } },
  ],
  webServer: {
    command: `npm run db:migrate && npm run start -- --hostname 127.0.0.1 --port ${port}`,
    url: `${baseURL}/api/health`,
    env: { DATABASE_URL: databaseUrl, DATABASE_MIGRATION_URL: databaseUrl, CRON_SECRET: testCronSecret, DEMO_ENABLED: "true" },
    timeout: 120_000,
  },
});
