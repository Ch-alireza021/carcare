import { expect, test } from "@playwright/test";

test("visitors get separate demo accounts with sample data", async ({ page, browser, baseURL }) => {
  await page.goto("/fa");
  await expect(page.getByRole("heading", { name: "سوابق خودرو را یک‌جا نگه دارید" })).toBeVisible();
  await page.getByRole("link", { name: "English" }).click();
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("Front brake pad replacement", { exact: false })).toBeVisible();
  const demoCar = page.getByRole("link", { name: /Peugeot 206/ });
  const vehiclePath = (await demoCar.getAttribute("href"))!;
  const vehicleId = vehiclePath.split("/").pop()!;
  expect((await page.request.put(`/api/vehicles/${vehicleId}/photo`, {
    headers: { origin: baseURL! },
  })).status()).toBe(403);

  const other = await browser.newContext({ baseURL });
  try {
    const start = await other.request.post("/api/demo", { headers: { origin: baseURL!, "x-carcare-locale": "en" } });
    expect(start.status()).toBe(204);
    expect((await other.request.get(`/api/vehicles/${vehicleId}`)).status()).toBe(404);
    const otherPage = await other.newPage();
    await otherPage.goto("/en");
    const otherCar = otherPage.getByRole("link", { name: /Peugeot 206/ });
    await expect(otherCar).toBeVisible();
    expect(await otherCar.getAttribute("href")).not.toBe(vehiclePath);
  } finally {
    await other.close();
  }
});
