import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT || 3000);
// Set BASE_URL to run against a deployed site instead of a local server.
const BASE_URL = process.env.BASE_URL;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: BASE_URL ?? `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: BASE_URL ? undefined : {
    // Scripted suspects: no model calls, identical answers on every run.
    command: `MN_SCRIPTED=1 npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
