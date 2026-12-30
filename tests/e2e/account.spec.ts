import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("register, save private settings, sign out, and sign in", async ({ page }) => {
  const email = `account-${randomUUID()}@example.test`;
  const password = "local-e2e-password";

  await page.goto("/en/settings");
  await expect(page).toHaveURL(/\/en\/login$/);
  await page.getByRole("link", { name: "Create account" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Playwright driver");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();

  await page.goto("/en/settings");
  await page.getByLabel("Calendar").selectOption("jalali");
  await page.getByLabel("Currency display").selectOption("rial");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByTestId("action-toast")).toHaveText("Saved");
  await page.reload();
  await expect(page.getByLabel("Currency display")).toHaveValue("rial");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/en\/login$/);
  await page.goto("/en/settings");
  await expect(page).toHaveURL(/\/en\/login$/);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Email or password is incorrect." })).toBeVisible();
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
});

test("mobile shell preserves the page when switching direction", async ({ page }) => {
  await page.goto("/fa/more");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/more$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
});
