import { expect, test } from "@playwright/test";

test("the app serves a localized offline page without storing private caches", async ({ page, context }) => {
  await page.goto("/fa");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  const manifest = await page.request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  const { icons, display } = await manifest.json();
  expect(display).toBe("standalone");
  for (const { src } of icons) {
    expect((await page.request.get(src)).headers()["content-type"]).toBe("image/png");
  }
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  try {
    await page.goto("/fa/vehicles");
    await expect(page.getByRole("heading", { name: "اتصال اینترنت قطع است" })).toBeVisible();
    await page.goto("/en/vehicles");
    await expect(page.getByRole("heading", { name: "You’re offline" })).toBeVisible();
    expect(await page.evaluate(() => caches.keys())).toEqual([]);
  } finally {
    await context.setOffline(false);
  }
  await page.goto("/en/more");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
});

test("the bilingual shell fits phone, tablet, and desktop widths", async ({ page }) => {
  for (const width of [320, 375, 420, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [locale, direction, name] of [["fa", "rtl", "ماشین من"], ["en", "ltr", "My Car"]]) {
      await page.goto(`/${locale}/more`);
      await expect(page.locator("html")).toHaveAttribute("dir", direction);
      await expect(page).toHaveTitle(name);
      const header = page.getByRole("banner");
      const title = header.getByRole("link", { name, exact: true });
      await expect(title).toBeVisible();
      const headerBox = (await header.boundingBox())!;
      const titleBox = (await title.boundingBox())!;
      expect(titleBox.x + titleBox.width / 2).toBeCloseTo(headerBox.x + headerBox.width / 2, 0);
      const startBox = (await header.locator(":scope > div").first().boundingBox())!;
      const endBox = (await header.locator(":scope > div").last().boundingBox())!;
      const [leftBox, rightBox] = direction === "rtl" ? [endBox, startBox] : [startBox, endBox];
      expect(leftBox.x + leftBox.width).toBeLessThanOrEqual(titleBox.x);
      expect(rightBox.x).toBeGreaterThanOrEqual(titleBox.x + titleBox.width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const activeNav = width < 768 ? page.locator("nav.fixed") : page.locator("aside nav");
      await expect(activeNav).toBeVisible();
      if (width >= 768) {
        const sidebarColor = await page.locator("aside").evaluate((element) => getComputedStyle(element).backgroundColor);
        await expect(header).toHaveCSS("background-color", sidebarColor);
      }
    }
  }
});
