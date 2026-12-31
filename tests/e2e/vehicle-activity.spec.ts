import { pickCalendarDay } from "./calendar-fixture";
import { expect, test } from "@playwright/test";
import { createTestVehicle, registerDriver } from "./vehicle-fixture";

test("vehicle activity searches older records and filters an inclusive date range", async ({ page, baseURL }) => {
  const origin = baseURL!;
  await registerDriver(page.request, origin);
  const vehicle = await createTestVehicle(page.request, origin);
  const repairs = [
    { title: "Starter replacement", openedOn: "2025-03-21" },
    ...Array.from({ length: 12 }, (_, index) => ({
      title: `Routine repair ${index + 1}`, openedOn: "2025-04-04",
    })),
  ];
  for (const repair of repairs) {
    const response = await page.request.post(`/api/vehicles/${vehicle}/repairs`, {
      headers: { origin },
      data: { ...repair, status: "new", completedOn: null, amountRials: null, description: "" },
    });
    expect(response.status()).toBe(201);
  }

  await page.goto(`/en/vehicles/${vehicle}`);
  const activity = page.getByRole("region", { name: "Vehicle activity" });
  await expect(activity.locator("ol > li")).toHaveCount(10);
  await expect(activity.getByText("Page 1 of 2")).toBeVisible();
  await expect(activity.getByText("Starter replacement")).toHaveCount(0);
  await activity.getByRole("link", { name: "Next page" }).click();
  await expect(activity.getByText("Starter replacement")).toBeVisible();
  await activity.getByRole("link", { name: "Previous page" }).click();
  await expect(activity.getByLabel("Search activity")).toBeHidden();
  await activity.locator("summary").getByText("Activity filters", { exact: true }).click();
  await activity.getByLabel("Search activity").fill("starter");
  await activity.getByLabel("Activity type").selectOption("repairs");
  await pickCalendarDay(page, activity.getByLabel("From date", { exact: true }), 2025, 3, 21);
  await pickCalendarDay(page, activity.getByLabel("To date", { exact: true }), 2025, 3, 21);
  await page.evaluate(() => { document.documentElement.dataset.activityNavigation = "same-document"; });
  await activity.getByRole("button", { name: "Apply filters" }).click();
  await expect(activity.locator("ol > li")).toHaveCount(1);
  await expect(activity.getByText("Starter replacement")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-activity-navigation", "same-document");
  await expect(activity.getByLabel("Search activity")).toBeHidden();
  await activity.locator("summary").getByText("Activity filters", { exact: true }).click();
  await pickCalendarDay(page, activity.getByLabel("From date", { exact: true }), 2025, 3, 22);
  await pickCalendarDay(page, activity.getByLabel("To date", { exact: true }), 2025, 3, 22);
  await activity.getByRole("button", { name: "Apply filters" }).click();
  await expect(activity.getByText("No activity matches these filters.")).toBeVisible();
  await activity.locator("summary").getByText("Activity filters", { exact: true }).click();
  await activity.getByRole("link", { name: "Clear filters" }).click();
  await expect(activity.getByLabel("Search activity")).toBeHidden();
  await activity.locator("summary").getByText("Activity filters", { exact: true }).click();
  await expect(activity.getByLabel("Search activity")).toBeEmpty();

  await page.goto(`/fa/vehicles/${vehicle}`);
  const persianActivity = page.getByRole("region", { name: "فعالیت‌های خودرو" });
  await persianActivity.locator("summary").getByText("فیلتر فعالیت‌ها", { exact: true }).click();
  await pickCalendarDay(page, persianActivity.getByLabel("از تاریخ", { exact: true }), 1404, 1, 1);
  await pickCalendarDay(page, persianActivity.getByLabel("تا تاریخ", { exact: true }), 1404, 1, 1);
  await persianActivity.getByRole("button", { name: "اعمال فیلترها" }).click();
  await expect(persianActivity.locator("ol > li")).toHaveCount(1);
  await expect(persianActivity.getByText("Starter replacement")).toBeVisible();
});
