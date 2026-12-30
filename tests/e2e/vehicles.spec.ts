import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

async function register(page: Page) {
  await page.goto("/en/register");
  await page.getByLabel("Name", { exact: true }).fill("Vehicle owner");
  await page.getByLabel("Email", { exact: true }).fill(`driver-${randomUUID()}@example.test`);
  await page.getByLabel("Password", { exact: true }).fill("local-e2e-password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
}

test("vehicle CRUD and dashboard are isolated between accounts", async ({ page, browser, baseURL }) => {
  await register(page);
  await page.goto("/en/vehicles");
  await expect(page.getByText("You have no vehicles yet.")).toBeVisible();
  await page.getByRole("link", { name: "Add vehicle" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Roadster");
  await page.getByLabel("Make", { exact: true }).fill("Test make");
  await page.getByLabel("Model", { exact: true }).fill("Test model");
  await page.getByLabel("Odometer (km)", { exact: true }).fill("34000");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Roadster" })).toBeVisible();
  await expect(page.getByText("34,000", { exact: true })).toBeVisible();
  const path = new URL(page.url()).pathname;
  const id = path.split("/").at(-1);
  const profile = page.getByRole("navigation", { name: "Vehicle profile" });
  await profile.getByRole("link", { name: "Odometer history" }).click();
  await expect(page).toHaveURL(new RegExp(`/vehicles/${id}/odometer$`));
  await expect(profile.getByRole("link", { name: "Odometer history" })).toHaveAttribute("aria-current", "page");
  await page.getByLabel("New odometer reading (km)").fill("34125");
  await page.getByRole("button", { name: "Record odometer" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved");
  const history = page.locator("#odometer");
  await expect(history.getByText("34,125 km", { exact: true })).toBeVisible();
  await expect(history.getByText("34,000 km", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "فارسی" }).click();
  await expect(page).toHaveURL(new RegExp(`/fa/vehicles/${id}/odometer$`));
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(new RegExp(`/en/vehicles/${id}/odometer$`));
  const origin = new URL(page.url()).origin;
  expect((await page.request.post(`/api/vehicles/${id}/odometer`, {
    headers: { origin }, data: { mileage: 34000 },
  })).status()).toBe(409);
  await profile.getByRole("link", { name: "Overview" }).click();
  await expect(page.getByText("34,125", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Edit vehicle" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Updated roadster");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Updated roadster" })).toBeVisible();
  await page.goto("/en");
  await expect(page.getByRole("link", { name: /Updated roadster/ })).toBeVisible();

  const other = await browser.newContext({ baseURL });
  try {
    const otherPage = await other.newPage();
    await register(otherPage);
    await expect(otherPage.getByRole("link", { name: /Updated roadster/ })).toHaveCount(0);
    await otherPage.goto("/en/vehicles");
    await expect(otherPage.getByText("You have no vehicles yet.")).toBeVisible();
    expect((await otherPage.goto(path))?.status()).toBe(404);
    expect((await otherPage.goto(`${path}/odometer`))?.status()).toBe(404);
    expect((await other.request.get(`/api/vehicles/${id}`)).status()).toBe(404);
    const headers = { origin };
    expect((await other.request.post(`/api/vehicles/${id}/odometer`, {
      headers, data: { mileage: 35000 },
    })).status()).toBe(404);
    expect((await other.request.get(`/api/vehicles/${id}/photo`)).status()).toBe(404);
    expect((await other.request.put(`/api/vehicles/${id}/photo`, { headers, data: "test" })).status()).toBe(404);
    expect((await other.request.patch(`/api/vehicles/${id}`, {
      headers,
      data: { name: "Changed", make: "Test", model: "Test", modelYear: null, plate: "" },
    })).status()).toBe(404);
    expect((await other.request.delete(`/api/vehicles/${id}`, { headers })).status()).toBe(404);
  } finally {
    await other.close();
  }

  await page.goto(path);
  await expect(page.getByRole("heading", { name: "Updated roadster" })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete vehicle" }).click();
  await expect(page.getByText("You have no vehicles yet.")).toBeVisible();
  expect((await page.goto(path))?.status()).toBe(404);
});
