import { expect, test, type Page } from "@playwright/test";

const PAGES = ["/", "/checkout", "/admin", "/admin/orders", "/admin/batches", "/admin/beans"];

test.use({ viewport: { width: 375, height: 812 } });

async function enterDemo(page: Page) {
  await page.goto("/admin/login");
  await page.getByRole("button", { name: "Enter the demo as owner" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

for (const path of PAGES) {
  test(`no horizontal overflow and no console errors on ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));

    if (path.startsWith("/admin")) await enterDemo(page);
    await page.goto(path);
    await page.waitForLoadState("networkidle");

    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(375);
    expect(errors).toEqual([]);
  });
}

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the roast scene shows its final readout", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".scene-roast")).toContainText("Dropped");
  });
});
