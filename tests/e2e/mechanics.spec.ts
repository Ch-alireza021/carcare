import { expect, test } from "@playwright/test";
import { registerDriver } from "./vehicle-fixture";

test("private mechanic directory supports specialties, favorites and ownership", async ({ page, browser, baseURL }) => {
  const origin = baseURL!;
  await registerDriver(page.request, origin);
  await page.goto("/en/mechanics");
  await expect(page.getByText("Your mechanic directory is empty.")).toBeVisible();
  await page.getByRole("button", { name: "Add mechanic", exact: true }).click();
  const add = page.getByRole("form", { name: "Add mechanic" });
  await add.getByLabel("Mechanic name").fill("Private workshop");
  await add.getByLabel("Phone", { exact: true }).fill("+982112345678");
  await add.getByLabel("Engine mechanic").check();
  await add.getByLabel("Brake specialist").check();
  await add.getByLabel("Favorite").check();
  await add.getByLabel("Latitude").fill("35.7");
  await add.getByLabel("Longitude").fill("51.4");
  const pending = page.waitForResponse((response) =>
    response.url().endsWith("/api/mechanics") && response.request().method() === "POST");
  await add.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  const created = await pending;
  expect(created.status()).toBe(201);
  const { id } = await created.json() as { id: string };
  const card = page.getByRole("article").filter({ hasText: "Private workshop" });
  await expect(card).toContainText("Engine mechanic");
  await expect(card).toContainText("Brake specialist");
  await expect(card.getByRole("link", { name: "Call" })).toHaveAttribute("href", "tel:+982112345678");
  await card.getByRole("button", { name: "Edit mechanic", exact: true }).click();
  const edit = card.getByRole("form", { name: "Edit mechanic" });
  await edit.getByLabel("Mechanic name").fill("Updated workshop");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  await expect(page.getByRole("heading", { name: "Updated workshop" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Updated workshop" })).toBeVisible();
  await page.getByRole("article").filter({ hasText: "Updated workshop" }).getByRole("button", { name: "Edit mechanic", exact: true }).click();

  const other = await browser.newContext({ baseURL });
  try {
    await registerDriver(other.request, origin);
    const otherPage = await other.newPage();
    await otherPage.goto("/en/mechanics");
    await expect(otherPage.getByText("Your mechanic directory is empty.")).toBeVisible();
    expect((await other.request.delete(`/api/mechanics/${id}`, { headers: { origin } })).status()).toBe(404);
  } finally {
    await other.close();
  }

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete mechanic" }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Deleted");
  await expect(page.getByText("Your mechanic directory is empty.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Your mechanic directory is empty.")).toBeVisible();
});
