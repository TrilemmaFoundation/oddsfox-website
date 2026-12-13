import { expect, test } from "@playwright/test";

// This project serves an edition whose external_context.people is null, the real edition's current state.
test("with people null, methods explains that no account IDs exist and shows no average", async ({ page }) => {
  await page.goto("/world-cup-2026/methods");
  await expect(page.getByRole("heading", { level: 2, name: "What we know about people" })).toBeVisible();
  const people = page.getByRole("region", { name: "What we know about people" });
  await expect(people.getByText("Kalshi's public data has no account IDs, so the number of people who lost money cannot be counted.")).toBeVisible();
  await expect(page.getByTestId("avg-loss-per-trader")).toHaveCount(0);
  await expect(page.getByText("This group average cannot tell us how many people lost money.")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Synthetic source (test fixture)" })).toBeVisible();
});

// This project's catalogue has no Polymarket edition, as the published one has none yet.
test("without a Polymarket edition there is no comparison, no header item, and its page says pending", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(page.locator("#venues")).toHaveCount(0);
  await expect(page.getByText("Polymarket")).toHaveCount(0);
  await page.goto("/");
  await expect(page.getByText("Polymarket")).toHaveCount(0);
  await page.goto("/world-cup-2026/polymarket");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Who lost money on Polymarket's 2026 World Cup markets");
  await expect(page.getByText("First edition pending.")).toBeVisible();
});
