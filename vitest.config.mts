import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests for the logic in lib/. Pages and user flows are covered by the
// Playwright tests in tests/e2e, against a production build.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    setupFiles: ["tests/unit/setup.ts"],
    // A fixed site URL keeps links and calendar files the same on every machine.
    env: { NEXT_PUBLIC_SITE_URL: "https://www.nextratedecision.com" },
  },
});
