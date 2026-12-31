import { expect, test } from "@playwright/test";
import { createTestVehicle, registerDriver } from "./vehicle-fixture";

test("repair CRUD and attachment endpoints respect vehicle ownership", async ({ page, browser, baseURL }) => {
  const origin = baseURL!;
  await registerDriver(page.request, origin);
  const vehicle = await createTestVehicle(page.request, origin);
  const endpoint = `/api/vehicles/${vehicle}/repairs`;
  await page.goto(`/en/vehicles/${vehicle}/repairs`);
  await expect(page.getByText("No repairs recorded for this vehicle.")).toBeVisible();
  await page.getByRole("button", { name: "Add repair", exact: true }).click();
  const add = page.getByRole("form", { name: "Add repair" });
  await add.getByRole("button", { name: "Save" }).click();
  await expect(add.getByLabel("Repair title")).toBeFocused();
  await expect(add.getByLabel("Repair title")).toHaveAccessibleDescription("Please complete this field.");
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
  await expect(page.getByText("Total repair cost", { exact: true }).locator("..")).toContainText("10,000 Toman");
  const search = page.getByRole("searchbox", { name: "Search repairs" });
  await search.fill("Alternator");
  await search.press("Enter");
  await expect(page.getByText("No records match these filters.")).toBeVisible();
  await search.fill("brake");
  await search.press("Enter");
  await expect(card).toBeVisible();
  await page.goto(`/en/vehicles/${vehicle}/repairs`);
  await card.getByRole("button", { name: "Edit repair", exact: true }).click();
  const edit = card.getByRole("form", { name: "Edit repair" });
  await edit.getByLabel("Status").selectOption("completed");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  await expect(card.getByText("Completed", { exact: true }).filter({ visible: true })).toBeVisible();
  await page.reload();
  await expect(card.getByText("Completed", { exact: true }).filter({ visible: true })).toBeVisible();
  await card.getByRole("button", { name: "Edit repair", exact: true }).click();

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
  const add = page.getByRole("button", { name: "افزودن تعمیر", exact: true });
  const dialog = page.getByRole("dialog", { name: "افزودن تعمیر" });
  await expect(dialog).toHaveCount(0);
  await add.click();
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("عنوان تعمیر").fill("تغییر ذخیره‌نشده");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(add).toBeFocused();
  await add.click();
  const form = dialog.getByRole("form", { name: "افزودن تعمیر" });
  const title = form.getByLabel("عنوان تعمیر");
  const save = form.getByRole("button", { name: "ذخیره", exact: true });
  const toast = page.getByTestId("action-toast");
  const toastContainer = toast.locator("..");
  await expect(title).toHaveValue("");
  await save.click();
  await expect(title).toBeFocused();
  await expect(title).toHaveAttribute("aria-invalid", "true");
  await expect(title).toHaveAccessibleDescription("این فیلد را تکمیل کنید.");
  await expect(form.getByText("این فیلد را تکمیل کنید.", { exact: true })).toBeVisible();

  await title.fill("   ");
  await save.click();
  await expect(title).toHaveAccessibleDescription("مقدار را با قالب درست وارد کنید.");
  await expect(toast).toHaveCount(0);

  const repairTitle = "تعمیر موتور";
  await title.fill(repairTitle);
  await expect(title).not.toHaveAttribute("aria-invalid");
  const openedOn = form.getByLabel("تاریخ شروع", { exact: true });
  const initialDate = await openedOn.inputValue();
  await openedOn.pressSequentially("1404/12/30");
  await expect(openedOn).toHaveValue(initialDate);
  await openedOn.evaluate((input) => input.scrollIntoView({ block: "end" }));
  const trigger = form.getByRole("button", { name: "باز کردن تقویم برای تاریخ شروع" });
  await trigger.scrollIntoViewIfNeeded();
  const layout = () => page.evaluate(() => ({
    scroll: window.scrollY,
    height: document.documentElement.scrollHeight,
    sidebarTop: document.querySelector("aside")?.getBoundingClientRect().top,
  }));
  const before = await layout();
  await trigger.click();
  const calendar = page.getByRole("group", { name: "تقویم شمسی" });
  await expect(calendar).toHaveCSS("position", "fixed");
  await expect(calendar).toBeInViewport({ ratio: 0.99 });
  expect(await layout()).toEqual(before);
  await calendar.getByRole("button", { name: "سال", exact: true }).click();
  await calendar.getByRole("button", { name: "۱۴۰۴", exact: true }).click();
  await calendar.getByRole("button", { name: "ماه", exact: true }).click();
  await calendar.getByRole("button", { name: "فروردین", exact: true }).click();
  await calendar.getByRole("button", { name: "۱ فروردین ۱۴۰۴", exact: true }).click();
  await expect(openedOn).toHaveValue("۱۴۰۴/۱/۱");
  await form.getByRole("combobox", { name: /وضعیت/ }).selectOption("completed");
  const completedOn = form.getByLabel("تاریخ پایان", { exact: true });
  await expect(completedOn).toHaveAttribute("aria-readonly", "true");
  await form.getByRole("button", { name: "باز کردن تقویم برای تاریخ پایان" }).click();
  await calendar.getByRole("button", { name: "سال", exact: true }).click();
  await calendar.getByRole("button", { name: "۱۴۰۳", exact: true }).click();
  await calendar.getByRole("button", { name: "ماه", exact: true }).click();
  await calendar.getByRole("button", { name: "اسفند", exact: true }).click();
  await expect(calendar.getByRole("button", { name: "۳۰ اسفند ۱۴۰۳" })).toBeDisabled();
  await calendar.getByRole("button", { name: "ماه بعد" }).click();
  await calendar.getByRole("button", { name: "ماه", exact: true }).click();
  await calendar.getByRole("button", { name: "اردیبهشت", exact: true }).click();
  await calendar.getByRole("button", { name: "۱ اردیبهشت ۱۴۰۴", exact: true }).click();
  await page.route(endpoint, async (route) => {
    try {
      await expect(form.getByRole("button", { name: "در حال ذخیره…" })).toBeDisabled();
      await expect(toast).toHaveText("در حال ذخیره…");
      await expect(toastContainer).toHaveClass(/\bbg-blue-100\b/);
    } finally {
      await route.fulfill({ status: 503, json: { error: "unavailable" } });
    }
  }, { times: 1 });
  await save.click();
  await expect(form.getByRole("alert")).toHaveText("خطایی رخ داد. دوباره تلاش کنید.");
  await expect(toast).toHaveText("خطایی رخ داد. دوباره تلاش کنید.");
  await expect(toastContainer).toHaveClass(/\bbg-red-100\b/);
  await expect(title).toHaveValue(repairTitle);
  const card = page.getByRole("article").filter({ hasText: repairTitle });
  await expect(card).toHaveCount(0);

  const savedRepair = page.waitForResponse((response) =>
    new URL(response.url()).pathname === endpoint && response.request().method() === "POST");
  await save.click();
  const response = await savedRepair;
  expect(response.status()).toBe(201);
  expect(response.request().postDataJSON()).toMatchObject({ openedOn: "2025-03-21", completedOn: "2025-04-21" });
  await expect(toast).toHaveText("ذخیره شد");
  await expect(dialog).toHaveCount(0);
  await expect(toastContainer).toHaveCSS("position", "fixed");
  await expect(toastContainer).toHaveClass(/\bbg-emerald-100\b/);
  await expect(form.getByText("ذخیره شد", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "بستن پیام" }).click();
  await expect(toast).toHaveCount(0);
  await expect(card).toBeVisible();
  await page.reload();
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "ویرایش تعمیر", exact: true }).click();
  const edit = card.getByRole("form", { name: "ویرایش تعمیر" });
  await expect(edit.getByLabel("تاریخ شروع", { exact: true })).toHaveValue("۱۴۰۴/۱/۱");
  await expect(edit.getByLabel("تاریخ پایان", { exact: true })).toHaveValue("۱۴۰۴/۲/۱");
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
