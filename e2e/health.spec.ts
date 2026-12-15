import { expect, test } from "@playwright/test";

// Smoke E2E — does the SPA boot and talk to the API.
// Replace / extend with real user-journey tests per `react-e2e/SKILL.md`.

test("home page renders and reports API status", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome" })).toBeVisible();
  await expect(page.getByText("ok")).toBeVisible({ timeout: 10_000 });
});
