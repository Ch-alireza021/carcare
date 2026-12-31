import { pickCalendarDay } from "./calendar-fixture";
import { expect, test } from "@playwright/test";
import { createTestVehicle, registerDriver } from "./vehicle-fixture";

test("vehicle documents show expiration and protect document files", async ({ page, browser, baseURL }) => {
  const origin = baseURL!;
  await registerDriver(page.request, origin);
  const car = await createTestVehicle(page.request, origin);
  const endpoint = `/api/vehicles/${car}/documents`;
  await page.goto(`/en/vehicles/${car}/documents`);
  await page.getByRole("button", { name: "Add document", exact: true }).click();
  const add = page.getByRole("form", { name: "Add document" });
  await add.getByLabel("Document title").fill("Car insurance");
  const expiration = add.getByLabel("Expiration date", { exact: true });
  await expiration.pressSequentially("2020-01-01");
  await expect(expiration).toHaveValue("");
  await pickCalendarDay(page, expiration, 2020, 1, 1);
  const pending = page.waitForResponse((response) =>
    response.url().endsWith(endpoint) && response.request().method() === "POST");
  await add.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  const created = await pending;
  expect(created.status()).toBe(201);
  const { id } = await created.json() as { id: string };
  const card = page.getByRole("article").filter({ hasText: "Car insurance" });
  await expect(card.getByText("Expired", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Edit document", exact: true }).click();
  const edit = card.getByRole("form", { name: "Edit document" });
  await pickCalendarDay(page, edit.getByLabel("Expiration date", { exact: true }), 2090, 1, 1);
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  await expect(card.getByText(/2090/)).toBeVisible();
  await page.reload();
  await expect(card.getByText(/2090/)).toBeVisible();
  await card.getByRole("button", { name: "Edit document", exact: true }).click();
  await expect(card.getByText("Expired", { exact: true })).toHaveCount(0);

  const other = await browser.newContext({ baseURL });
  try {
    await registerDriver(other.request, origin);
    expect((await other.request.get(`${endpoint}/${id}/file`)).status()).toBe(404);
    expect((await other.request.put(`${endpoint}/${id}/file`, { headers: { origin }, data: "test" })).status()).toBe(404);
  } finally {
    await other.close();
  }
  page.once("dialog", (dialog) => dialog.accept());
  await edit.getByRole("button", { name: "Delete document" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Deleted");
  await expect(page.getByText("No documents recorded for this vehicle.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("No documents recorded for this vehicle.")).toBeVisible();
});
