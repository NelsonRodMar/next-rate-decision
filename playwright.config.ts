import { defineConfig, devices } from "@playwright/test";

const PORT = 3100; // not 3000, so a running `npm run dev` doesn't get in the way
const baseURL = `http://localhost:${PORT}`;

// End-to-end tests against a production build, on a desktop and a phone screen.
// Page data comes live from Polymarket and the central banks, as on the real site.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 300_000,
    // A placeholder key, so analytics run in the build but can never reach the real
    // PostHog project; the tests also intercept /ingest (see tests/e2e/fixtures.ts).
    env: { NEXT_PUBLIC_POSTHOG_KEY: "phc_e2e_placeholder" },
  },
});
