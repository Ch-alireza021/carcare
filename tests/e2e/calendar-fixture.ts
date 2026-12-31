import type { Locator, Page } from "@playwright/test";

export async function pickCalendarDay(page: Page, field: Locator, year: number, month: number, day: number) {
  await field.press("Enter");
  const calendar = page.getByRole("group", { name: /^(Gregorian calendar|تقویم شمسی)$/ });
  const persian = await page.locator("html").getAttribute("lang") === "fa";
  const format = new Intl.NumberFormat(persian ? "fa" : "en", { useGrouping: false });
  await calendar.getByRole("button", { name: /^(Year|سال)$/ }).click();
  await calendar.getByRole("group", { name: /^(Year|سال)$/ }).getByRole("button", { name: format.format(year), exact: true }).click();
  await calendar.getByRole("button", { name: /^(Month|ماه)$/ }).click();
  await calendar.getByRole("group", { name: /^(Month|ماه)$/ }).getByRole("button").nth(month - 1).click();
  const dayLabel = format.format(day);
  await calendar.getByRole("button", { name: new RegExp(`^${dayLabel} `) }).click();
}
