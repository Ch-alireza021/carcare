import { expect, test } from "@playwright/test";
import { createTestVehicle, registerDriver } from "./vehicle-fixture";
import { testCronSecret } from "./cron-fixture";

test("daily reminders stay private, avoid duplicates and respect preferences", async ({ page, browser, baseURL }) => {
  const origin = baseURL!;
  await registerDriver(page.request, origin);
  const vehicle = await createTestVehicle(page.request, origin);
  const api = `/api/vehicles/${vehicle}`;
  const headers = { origin };
  expect((await page.request.post(`${api}/documents`, {
    headers, data: { title: "Test insurance renewal", kind: "insurance", expiresOn: "2020-01-01" },
  })).status()).toBe(201);
  expect((await page.request.post(`${api}/parts`, {
    headers, data: { name: "Test belt replacement", brand: "", partNumber: "", notes: "",
      installedOn: null, replacementOn: null, replacementMileage: 10300, repairOrderId: null },
  })).status()).toBe(201);
  await page.goto(`/en/vehicles/${vehicle}/maintenance`);
  await page.getByText("Log service", { exact: true }).click();
  const serviceType = await page.getByRole("checkbox", { name: "Engine oil", exact: true }).getAttribute("value");
  expect((await page.request.post(`${api}/maintenance`, {
    headers, data: { typeId: serviceType, performedOn: "2020-01-01", mileage: 10000,
      intervalDays: 30, intervalKm: null, scheduleMode: "set", notes: "" },
  })).status()).toBe(201);

  const cron = "/api/cron/notifications";
  expect((await page.request.get(cron)).status()).toBe(401);
  expect((await page.request.get(cron, { headers: { authorization: "Bearer invalid" } })).status()).toBe(401);
  for (const attempt of [1, 2]) {
    expect((await page.request.get(cron, { headers: { authorization: `Bearer ${testCronSecret}` } })).status(), `cron run ${attempt}`).toBe(200);
  }
  await page.goto("/en/notifications");
  await expect(page.getByRole("heading", { name: "Test insurance renewal" })).toHaveCount(1);
  const renewal = page.getByRole("listitem").filter({ hasText: "Test insurance renewal" });
  await expect(renewal.getByText("Overdue", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Test belt replacement" })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Engine oil" })).toHaveCount(1);
  const read = page.waitForResponse((response) =>
    response.url().includes("/api/notifications/") && response.request().method() === "PATCH");
  await renewal.getByRole("button", { name: "Mark as read" }).click();
  const marked = await read;
  expect(marked.status()).toBe(204);
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  await expect(renewal.getByText("Read", { exact: true })).toBeVisible();
  await page.reload();
  await expect(renewal.getByText("Read", { exact: true })).toBeVisible();

  const other = await browser.newContext({ baseURL });
  try {
    await registerDriver(other.request, origin);
    const otherPage = await other.newPage();
    await otherPage.goto("/en/notifications");
    await expect(otherPage.getByText("No active reminders.")).toBeVisible();
    expect((await other.request.patch(new URL(marked.url()).pathname, { headers })).status()).toBe(404);
  } finally {
    await other.close();
  }

  await page.goto("/en/settings");
  await page.getByLabel("Part replacement reminders").uncheck();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  await page.goto("/en/notifications");
  await expect(page.getByRole("heading", { name: "Test belt replacement" })).toHaveCount(0);
  await expect(renewal.getByText("Read", { exact: true })).toBeVisible();
});
