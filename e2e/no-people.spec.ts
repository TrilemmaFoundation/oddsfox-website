import { expect, test } from "@playwright/test";

// This project serves an edition whose external_context.people is null, the real edition's current state.
test("with people null, methods explains that no account IDs exist and shows no average", async ({ page }) => {
  await page.goto("/world-cup-2026/methods");
  await expect(page.getByRole("heading", { level: 2, name: "People" })).toBeVisible();
  const people = page.getByRole("region", { name: "People" });
  await expect(people.getByText("Kalshi's public data has no account IDs, so the number of people who lost money cannot be counted.")).toBeVisible();
  await expect(page.getByTestId("avg-loss-per-trader")).toHaveCount(0);
  await expect(page.getByText("Total taker loss after fees across this edition")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Synthetic source (test fixture)" })).toBeVisible();
});
