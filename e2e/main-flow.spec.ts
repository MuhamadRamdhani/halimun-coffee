import { expect, test } from "@playwright/test";

test("order on the store, move it in the admin, change a price", async ({ page }) => {
  await page.goto("/");
  const gayo = page.locator("article[data-card]").filter({ hasText: "Gayo" });
  await gayo.getByRole("button", { name: "Add to bag" }).click();
  await gayo.getByRole("button", { name: "Add to bag" }).click();

  await page.getByRole("button", { name: /^Bag,/ }).first().click();
  await page.getByRole("link", { name: "Checkout" }).click();
  await expect(page).toHaveURL(/\/checkout/);
  await page.getByRole("button", { name: "Place order" }).click();

  await expect(page.getByText("HLM-1063").first()).toBeVisible({ timeout: 20_000 });
  await page.getByRole("link", { name: "See this order in the admin demo" }).click();
  await page.getByRole("button", { name: "Enter the demo as owner" }).click();

  // The deep link lands on the open drawer with masked contact details
  const drawer = page.getByRole("dialog", { name: "HLM-1063" });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText("a***@example.com")).toBeVisible();
  await expect(drawer.getByText("Address hidden · Bandung")).toBeVisible();

  await drawer.getByRole("button", { name: "Start roasting" }).click();
  await expect(drawer.locator('[data-tone="roasting"]')).toHaveText("Roasting");

  // A price change in the admin reaches the store; restore it so reruns stay stable
  await page.goto("/admin/beans");
  const card = page.getByRole("form", { name: "Gayo" });
  const price = card.getByLabel("250 g price");
  const original = await price.inputValue();
  try {
    await price.fill("20");
    await card.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Saved. Gayo now shows $20 for 250 g on the store.")).toBeVisible();

    await page.goto("/");
    await expect(page.locator("article[data-card]").filter({ hasText: "Gayo" })).toContainText("$20");
  } finally {
    await page.goto("/admin/beans");
    const back = page.getByRole("form", { name: "Gayo" });
    await back.getByLabel("250 g price").fill(original);
    await back.getByRole("button", { name: "Save changes" }).click();
    // Wait for the save to finish; the button is also disabled while it is pending
    await expect(page.getByText(`Saved. Gayo now shows $${original} for 250 g on the store.`)).toBeVisible();
  }
  await page.goto("/");
  await expect(page.locator("article[data-card]").filter({ hasText: "Gayo" })).toContainText(`$${original}`);
});
