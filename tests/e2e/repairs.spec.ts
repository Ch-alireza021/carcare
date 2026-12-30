import { expect, test } from "@playwright/test";
import { createTestVehicle, registerDriver } from "./vehicle-fixture";

test("repair CRUD and attachment endpoints respect vehicle ownership", async ({ page, browser, baseURL }) => {
  const origin = baseURL!;
  await registerDriver(page.request, origin);
  const vehicle = await createTestVehicle(page.request, origin);
  const endpoint = `/api/vehicles/${vehicle}/repairs`;
  await page.goto(`/en/vehicles/${vehicle}/repairs`);
  await expect(page.getByText("No repairs recorded for this vehicle.")).toBeVisible();
  await page.getByText("Add repair", { exact: true }).click();
  const add = page.getByRole("form", { name: "Add repair" });
  await add.getByLabel("Repair title").fill("Front brake replacement");
  await add.getByLabel("Cost (rials)").fill("100000");
  await add.getByLabel("Notes").fill("Replace both pads");
  const creation = page.waitForResponse((response) => response.url().endsWith(endpoint) && response.request().method() === "POST");
  await add.getByRole("button", { name: "Save" }).click();
  const created = await creation;
  expect(created.status()).toBe(201);
  const { id } = await created.json() as { id: string };
  const card = page.getByRole("article").filter({ hasText: "Front brake replacement" });
  await expect(card).toContainText("10,000 Toman");
  await card.getByText("Edit repair", { exact: true }).click();
  const edit = card.getByRole("form", { name: "Edit repair" });
  await edit.getByLabel("Status").selectOption("completed");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(card.getByText("Completed", { exact: true }).filter({ visible: true })).toBeVisible();

  const other = await browser.newContext({ baseURL });
  try {
    await registerDriver(other.request, origin);
    expect((await other.request.delete(`${endpoint}/${id}`, { headers: { origin } })).status()).toBe(404);
    expect((await other.request.post(`${endpoint}/${id}/attachments?kind=before`, {
      headers: { origin }, data: "not-an-image",
    })).status()).toBe(404);
  } finally {
    await other.close();
  }

  page.once("dialog", (dialog) => dialog.accept());
  await edit.getByRole("button", { name: "Delete repair" }).click();
  await expect(page.getByText("No repairs recorded for this vehicle.")).toBeVisible();
});
