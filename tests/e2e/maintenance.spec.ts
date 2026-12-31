import { expect, test } from "@playwright/test";
import { createTestVehicle, registerDriver } from "./vehicle-fixture";

test("service due dates and mileage reminders follow service history", async ({ page, browser, baseURL }) => {
  const origin = baseURL!;
  await registerDriver(page.request, origin);
  const vehicle = await createTestVehicle(page.request, origin);
  const endpoint = `/api/vehicles/${vehicle}/maintenance`;
  const path = `/en/vehicles/${vehicle}/maintenance`;
  await page.goto(path);
  const reminders = page.getByRole("region", { name: "Service reminders" });
  await expect(reminders.getByText("No active reminders.")).toBeVisible();
  await page.getByRole("button", { name: "Log service", exact: true }).click();
  const form = page.getByRole("form", { name: "Log service" });
  await form.getByRole("checkbox", { name: "Engine oil", exact: true }).check();
  await form.getByLabel("Reminder schedule").selectOption("set");
  await form.getByLabel("Repeat after (days)").fill("15");
  await form.getByLabel("Repeat after (km)").fill("300");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  await expect(reminders.getByText("Due at 10,300 km")).toBeVisible();
  await expect(reminders.getByText(/^Due on /)).toBeVisible();
  await expect(reminders.getByText("Upcoming", { exact: true })).toBeVisible();
  await page.goto(`/en/vehicles/${vehicle}`);
  const activity = page.getByRole("region", { name: "Vehicle activity" });
  await expect(activity.getByRole("link", { name: /Engine oil/ })).toBeVisible();
  await page.goto(path);

  const odometer = await page.request.post(`/api/vehicles/${vehicle}/odometer`, {
    headers: { origin }, data: { mileage: 10400 },
  });
  expect(odometer.status()).toBe(201);
  await page.reload();
  await expect(reminders.getByText("Overdue", { exact: true })).toBeVisible();

  const other = await browser.newContext({ baseURL });
  try {
    await registerDriver(other.request, origin);
    expect((await other.request.post(endpoint, { headers: { origin }, data: {} })).status()).toBe(404);
    const otherPage = await other.newPage();
    expect((await otherPage.goto(path))?.status()).toBe(404);
  } finally {
    await other.close();
  }

  const history = page.getByRole("region", { name: "Service history" });
  await history.getByRole("button", { name: "Edit service", exact: true }).click();
  const edit = history.getByRole("form", { name: "Edit service" });
  await edit.getByLabel("Service odometer (km)").fill("10300");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  await expect(reminders.getByText("Due at 10,600 km")).toBeVisible();
  await page.reload();
  await expect(reminders.getByText("Due at 10,600 km")).toBeVisible();
  await history.getByRole("button", { name: "Edit service", exact: true }).click();
  await expect(reminders.getByText("Upcoming", { exact: true })).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await edit.getByRole("button", { name: "Delete service" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Deleted");
  await expect(reminders.getByText("No active reminders.")).toBeVisible();
  await expect(history.getByText("No service records yet.")).toBeVisible();
  await page.reload();
  await expect(history.getByText("No service records yet.")).toBeVisible();
});

test("records oil, filters and a custom service together in Persian", async ({ page, baseURL }) => {
  const origin = baseURL!;
  await registerDriver(page.request, origin);
  const vehicle = await createTestVehicle(page.request, origin);
  const path = `/fa/vehicles/${vehicle}/maintenance`;
  await page.goto(path);
  const add = page.getByRole("button", { name: "ثبت سرویس", exact: true });
  await add.click();
  const form = page.getByRole("form", { name: "ثبت سرویس" });
  await form.getByRole("checkbox", { name: "روغن موتور", exact: true }).check();
  await form.getByRole("checkbox", { name: "فیلتر روغن", exact: true }).check();
  await form.getByRole("checkbox", { name: "سایر", exact: true }).check();
  await form.getByLabel("نام سرویس دیگر").fill("روان‌کاری لولاها");
  await form.getByRole("button", { name: "ذخیره", exact: true }).click();
  await expect(page.getByRole("heading", { name: "روان‌کاری لولاها", exact: true })).toBeVisible();
  await page.reload();
  for (const name of ["روغن موتور", "فیلتر روغن", "روان‌کاری لولاها"]) {
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  }
});
