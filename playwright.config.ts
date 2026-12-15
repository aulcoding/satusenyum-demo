import { defineConfig } from "@playwright/test";

// CI retries twice and reports to GitHub; a laptop fails at once, as a list.
const onCi = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false, // serial for DB isolation; revisit when scale demands
  // fullyParallel alone still runs FILES in parallel, one browser per worker, all
  // against one DB. One worker makes the run actually serial and holds one browser.
  workers: 1,
  forbidOnly: onCi,
  retries: (onCi && 2) || 0,
  reporter: (onCi && "github") || "list",
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
  },
  // Note: assumes the Rails API and Vite dev server are running externally
  // (e.g. via `foreman start -f Procfile.dev` in dev, or CI orchestration).
});
