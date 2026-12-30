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
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  const created = await creation;
  expect(created.status()).toBe(201);
  const { id } = await created.json() as { id: string };
  const card = page.getByRole("article").filter({ hasText: "Front brake replacement" });
  await expect(card).toContainText("10,000 Toman");
  await card.getByText("Edit repair", { exact: true }).click();
  const edit = card.getByRole("form", { name: "Edit repair" });
  await edit.getByLabel("Status").selectOption("completed");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  await expect(card.getByText("Completed", { exact: true }).filter({ visible: true })).toBeVisible();
  await page.reload();
  await expect(card.getByText("Completed", { exact: true }).filter({ visible: true })).toBeVisible();
  await card.getByText("Edit repair", { exact: true }).click();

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
  await expect(page.getByTestId("action-toast")).toHaveText("Deleted");
  await expect(page.getByText("No repairs recorded for this vehicle.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("No repairs recorded for this vehicle.")).toBeVisible();
});

test("Persian repair messages follow the actual result of saving and deleting", async ({ page, baseURL }) => {
  const origin = baseURL!;
  await registerDriver(page.request, origin);
  const vehicle = await createTestVehicle(page.request, origin);
  const endpoint = `/api/vehicles/${vehicle}/repairs`;
  await page.goto(`/fa/vehicles/${vehicle}/repairs`);
  await page.getByText("افزودن تعمیر", { exact: true }).click();
  const form = page.getByRole("form", { name: "افزودن تعمیر" });
  const title = form.getByLabel("عنوان تعمیر");
  const save = form.getByRole("button", { name: "ذخیره", exact: true });
  const toast = page.getByTestId("action-toast");
  const toastContainer = toast.locator("..");

  await title.fill("   ");
  await save.click();
  await expect(form.getByRole("alert")).toHaveText("مقادیر فرم را بررسی کنید.");
  await expect(toast).toHaveCount(0);

  const repairTitle = "تعمیر موتور";
  await title.fill(repairTitle);
  await page.route(endpoint, async (route) => {
    try {
      await expect(form.getByRole("button", { name: "در حال ذخیره…" })).toBeDisabled();
      await expect(toast).toHaveText("در حال ذخیره…");
      await expect(toastContainer).toHaveClass(/\bbg-blue-950\b/);
    } finally {
      await route.fulfill({ status: 503, json: { error: "unavailable" } });
    }
  }, { times: 1 });
  await save.click();
  await expect(form.getByRole("alert")).toHaveText("خطایی رخ داد. دوباره تلاش کنید.");
  await expect(toast).toHaveText("خطایی رخ داد. دوباره تلاش کنید.");
  await expect(toastContainer).toHaveClass(/\bbg-red-950\b/);
  await expect(title).toHaveValue(repairTitle);
  const card = page.getByRole("article").filter({ hasText: repairTitle });
  await expect(card).toHaveCount(0);

  await save.click();
  await expect(toast).toHaveText("ذخیره شد");
  await expect(toastContainer).toHaveCSS("position", "fixed");
  await expect(toastContainer).toHaveClass(/\bbg-emerald-950\b/);
  await expect(form.getByText("ذخیره شد", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "بستن پیام" }).click();
  await expect(toast).toHaveCount(0);
  await expect(card).toBeVisible();
  await page.reload();
  await expect(card).toBeVisible();
  await card.getByText("ویرایش تعمیر", { exact: true }).click();
  const remove = card.getByRole("button", { name: "حذف تعمیر" });
  page.once("dialog", async (dialog) => {
    expect(dialog.message()).toBe("این تعمیر حذف شود؟");
    await dialog.dismiss();
  });
  await remove.click();
  await expect(card).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await remove.click();
  await expect(toast).toHaveText("حذف شد");
  await expect(page.getByText("برای این خودرو تعمیری ثبت نشده است.")).toBeVisible();
  await page.reload();
  await expect(card).toHaveCount(0);
});
