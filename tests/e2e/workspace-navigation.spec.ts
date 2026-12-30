import { expect, test } from "@playwright/test";

test("the desktop sidebar keeps its collapsed state across locale changes and reloads", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en");
  const sidebar = page.locator("aside").getByRole("navigation", { name: "Navigation" });
  await expect(sidebar.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toHaveAttribute("aria-expanded", "false");
  await expect(sidebar.getByRole("link", { name: "Dashboard" })).toHaveAttribute("title", "Dashboard");
  await page.getByRole("link", { name: "فارسی" }).click();
  await expect(page).toHaveURL(/\/fa$/);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("button", { name: "باز کردن سایدبار" })).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "باز کردن سایدبار" }).click();
  await expect(page.getByRole("button", { name: "جمع کردن سایدبار" })).toHaveAttribute("aria-expanded", "true");
});

test("the mobile drawer opens from the right in Persian and closes on Escape or navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 840 });
  await page.goto("/fa");
  const menuButton = page.getByRole("button", { name: "باز کردن منو" });
  await menuButton.click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  const frame = (await drawer.boundingBox())!;
  expect(frame.x + frame.width).toBeCloseTo(390, 0);
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(menuButton).toBeFocused();
  await page.getByRole("button", { name: "بیشتر" }).click();
  await drawer.locator('a[href="/fa/vehicles"]').click();
  await expect(drawer).toBeHidden();
});
