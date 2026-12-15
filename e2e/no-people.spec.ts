import { expect, test } from "@playwright/test";

// This project serves an edition whose external_context.people is null, the real edition's current state.
test("with people null, methods explains that no account IDs exist and shows no average", async ({ page }) => {
  await page.goto("/world-cup-2026/methods");
  await expect(page.getByRole("heading", { level: 3, name: "What We Know About People" })).toBeVisible();
  const people = page.getByRole("region", { name: "What We Know About People" });
  await expect(people.getByText("Kalshi's public data has no account IDs, so the number of people who lost money cannot be counted.")).toBeVisible();
  await expect(page.getByTestId("avg-loss-per-trader")).toHaveCount(0);
  await expect(page.getByText("This group average cannot tell us how many people lost money.")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Synthetic source (test fixture)" })).toBeVisible();
});

// This project's catalogue has no Polymarket edition.
test("without a Polymarket edition the shared pages show Kalshi alone, with no comparison, nav or Polymarket section", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(page.locator("#venues")).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "On this page" })).toHaveCount(0);
  await expect(page.locator("section[aria-labelledby=polymarket]")).toHaveCount(0);
  await expect(page.getByText("Polymarket")).toHaveCount(0);
  await page.goto("/");
  await expect(page.getByText("Polymarket")).toHaveCount(0);
  await page.goto("/world-cup-2026/methods");
  await expect(page.locator("section[aria-labelledby=polymarket]")).toHaveCount(0);
  await expect(page.getByText("Polymarket")).toHaveCount(0);
  // The old Polymarket URL still redirects here, to a section that is not on this build.
  await page.goto("/world-cup-2026/polymarket");
  await expect(page).toHaveURL(/\/world-cup-2026#polymarket$/);
  await expect(page.locator("section[aria-labelledby=polymarket]")).toHaveCount(0);
});
