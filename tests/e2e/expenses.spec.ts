import { expect, test } from "@playwright/test";
import { createTestVehicle, registerDriver } from "./vehicle-fixture";

test("expenses support vehicle filters, period totals and tracked cost per kilometer", async ({ page, browser, baseURL }) => {
  const origin = baseURL!;
  await registerDriver(page.request, origin);
  const vehicle = await createTestVehicle(page.request, origin);
  expect((await page.request.post(`/api/vehicles/${vehicle}/odometer`, {
    headers: { origin }, data: { mileage: 10250 },
  })).status()).toBe(201);
  await page.goto("/en/expenses");
  await page.getByRole("button", { name: "Add expense", exact: true }).click();
  const add = page.getByRole("form", { name: "Add expense" });
  await add.getByRole("combobox", { name: "Vehicle", exact: true }).selectOption(vehicle);
  await add.getByRole("combobox", { name: "Category", exact: true }).selectOption("fuel");
  await add.getByLabel("Amount (Toman)", { exact: true }).fill("۱۲۵۰۰");
  await add.getByLabel("Notes").fill("Road trip fuel");
  const pending = page.waitForResponse((response) =>
    response.url().endsWith("/api/expenses") && response.request().method() === "POST");
  await add.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  const created = await pending;
  expect(created.status()).toBe(201);
  const { id } = await created.json() as { id: string };
  await expect(page.getByRole("article").filter({ hasText: "Road trip fuel" })).toContainText("12,500 Toman");

  await page.locator("summary").getByText("Expense filters", { exact: true }).click();
  const filter = page.getByRole("form", { name: "Expense filters" });
  await filter.getByRole("combobox", { name: "Filter by vehicle" }).selectOption(vehicle);
  await filter.getByRole("combobox", { name: "Filter by category" }).selectOption("fuel");
  await filter.getByRole("combobox", { name: "Chart period" }).selectOption("year");
  await filter.getByRole("button", { name: "Apply filters" }).click();
  const summary = page.getByRole("region", { name: "Expense summary" });
  await expect(summary.getByText("Yearly totals (Gregorian)")).toBeVisible();
  await expect(summary.getByText("50 Toman", { exact: true })).toBeVisible();

  const card = page.getByRole("article").filter({ hasText: "Road trip fuel" });
  await card.getByRole("button", { name: "Edit expense", exact: true }).click();
  const edit = card.getByRole("form", { name: "Edit expense" });
  await edit.getByLabel("Amount (Toman)").fill("15000");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  await expect(summary.getByText("60 Toman", { exact: true })).toBeVisible();
  await page.reload();
  await expect(summary.getByText("60 Toman", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Edit expense", exact: true }).click();

  const other = await browser.newContext({ baseURL });
  try {
    await registerDriver(other.request, origin);
    expect((await other.request.delete(`/api/expenses/${id}`, { headers: { origin } })).status()).toBe(404);
    const otherPage = await other.newPage();
    await otherPage.goto("/en/expenses");
    await expect(otherPage.getByText("No expenses match these filters.")).toBeVisible();
  } finally {
    await other.close();
  }
  page.once("dialog", (dialog) => dialog.accept());
  await edit.getByRole("button", { name: "Delete expense" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Deleted");
  await expect(page.getByText("No expenses match these filters.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("No expenses match these filters.")).toBeVisible();
});
