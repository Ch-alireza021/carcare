import { expect, test } from "@playwright/test";
import { createTestVehicle, registerDriver } from "./vehicle-fixture";

test("parts are linked to an owned car and repair, with a replacement threshold", async ({ page, browser, baseURL }) => {
  const origin = baseURL!;
  await registerDriver(page.request, origin);
  const vehicle = await createTestVehicle(page.request, origin);
  const anotherVehicle = await createTestVehicle(page.request, origin);
  const repair = await page.request.post(`/api/vehicles/${vehicle}/repairs`, {
    headers: { origin }, data: {
      title: "Brake service", status: "new", openedOn: "2026-01-01", completedOn: null, description: "", amountRials: null,
    },
  });
  expect(repair.status()).toBe(201);
  const { id: repairId } = await repair.json() as { id: string };
  const forged = await page.request.post(`/api/vehicles/${anotherVehicle}/parts`, {
    headers: { origin }, data: {
      name: "Brake pad", brand: "", partNumber: "", notes: "", installedOn: null,
      replacementOn: null, replacementMileage: null, repairOrderId: repairId,
    },
  });
  expect(forged.status()).toBe(400);

  const endpoint = `/api/vehicles/${vehicle}/parts`;
  await page.goto(`/en/vehicles/${vehicle}/parts`);
  await page.getByRole("button", { name: "Add part", exact: true }).click();
  const add = page.getByRole("form", { name: "Add part" });
  await add.getByLabel("Part name").fill("Brake pad");
  await add.getByLabel("Linked repair").selectOption(repairId);
  await add.getByLabel("Replacement odometer (km)").fill("9500");
  const creation = page.waitForResponse((response) =>
    response.url().endsWith(endpoint) && response.request().method() === "POST");
  await add.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  const response = await creation;
  expect(response.status()).toBe(201);
  const { id } = await response.json() as { id: string };
  const part = page.getByRole("article").filter({ hasText: "Brake pad" });
  await expect(part.getByText("Brake service", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(part.getByText("Replacement overdue")).toBeVisible();
  await part.getByRole("button", { name: "Edit part", exact: true }).click();
  const edit = part.getByRole("form", { name: "Edit part" });
  await edit.getByLabel("Replacement odometer (km)").fill("15000");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  await expect(part.getByText("Replace at 15,000 km")).toBeVisible();
  await page.reload();
  await expect(part.getByText("Replace at 15,000 km")).toBeVisible();
  await part.getByRole("button", { name: "Edit part", exact: true }).click();

  const other = await browser.newContext({ baseURL });
  try {
    await registerDriver(other.request, origin);
    expect((await other.request.delete(`${endpoint}/${id}`, { headers: { origin } })).status()).toBe(404);
  } finally {
    await other.close();
  }
  page.once("dialog", (dialog) => dialog.accept());
  await edit.getByRole("button", { name: "Delete part" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Deleted");
  await expect(page.getByText("No parts recorded for this vehicle.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("No parts recorded for this vehicle.")).toBeVisible();
});
