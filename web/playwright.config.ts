import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end smoke of the studio floor and Watch.
 *
 * Target: `E2E_BASE_URL` when set (a preview or production deployment, read-only
 * checks only), otherwise `npm run dev` on port 8080, started by Playwright.
 *
 * `E2E_WRITE=0` skips the ingest submission (use it against a shared deployment
 * so the smoke never writes a job into a persistent Floor).
 */
const DEV_URL = "http://127.0.0.1:8080";
const baseURL = process.env.E2E_BASE_URL?.replace(/\/+$/, "") || DEV_URL;
const external = Boolean(process.env.E2E_BASE_URL);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL,
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
  },
  projects: [{ name: "chromium" }],
  webServer: external
    ? undefined
    : {
        command: "npm run dev",
        url: DEV_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
        stdout: "ignore",
        stderr: "pipe",
      },
});
