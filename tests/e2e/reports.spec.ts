import { expect, test, type APIRequestContext } from "@playwright/test";
import ExcelJS from "exceljs";
import { createTestVehicle, registerDriver } from "./vehicle-fixture";

async function addExpense(request: APIRequestContext, origin: string, vehicleId: string, notes: string) {
  const response = await request.post("/api/expenses", {
    headers: { origin }, data: { vehicleId, category: "fuel", amountRials: "125005", occurredOn: "2026-01-15", notes },
  });
  expect(response.status()).toBe(201);
}

test("PDF and Excel exports support Persian and include only the signed-in account", async ({ page, browser, request, baseURL }) => {
  const origin = baseURL!;
  const excelUrl = "/api/reports/xlsx?kind=expenses&locale=en";
  expect((await request.get(excelUrl)).status()).toBe(401);
  await registerDriver(page.request, origin);
  const vehicle = await createTestVehicle(page.request, origin);
  const note = "=2+2 هزینهٔ خودروی من";
  await addExpense(page.request, origin, vehicle, note);

  const other = await browser.newContext({ baseURL });
  try {
    await registerDriver(other.request, origin);
    const otherVehicle = await createTestVehicle(other.request, origin);
    await addExpense(other.request, origin, otherVehicle, "Other account private expense");

    await page.goto("/en/reports");
    await page.getByRole("link", { name: "Expense history" }).click();
    await expect(page.getByRole("cell", { name: note, exact: true })).toBeVisible();
    await expect(page.getByText("Other account private expense")).toHaveCount(0);

    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: "Download Excel" }).click();
    expect((await download).suggestedFilename()).toBe("carcare-expenses.xlsx");
    const excel = await page.request.get(excelUrl);
    expect(excel.status()).toBe(200);
    expect(excel.headers()["cache-control"]).toContain("no-store");
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(new Uint8Array(await excel.body()).buffer);
    const sheet = workbook.worksheets[0];
    expect(sheet.rowCount).toBe(2);
    expect(sheet.getCell("D2").value).toBe(12500.5);
    expect(sheet.getCell("E2").value).toBe(note);

    const otherWorkbook = new ExcelJS.Workbook();
    await otherWorkbook.xlsx.load(new Uint8Array(await (await other.request.get(excelUrl)).body()).buffer);
    expect(otherWorkbook.worksheets[0].rowCount).toBe(2);
    expect(otherWorkbook.worksheets[0].getCell("E2").value).toBe("Other account private expense");

    await page.getByRole("link", { name: "فارسی" }).click();
    await expect(page).toHaveURL(/\/fa\/reports\?kind=expenses$/);
    const pdfLink = page.getByRole("link", { name: "دانلود PDF" });
    await expect(pdfLink).toHaveAttribute("href", "/api/reports/pdf?kind=expenses&locale=fa");
    const pdf = await page.request.get((await pdfLink.getAttribute("href"))!);
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toBe("application/pdf");
    expect(pdf.headers()["content-disposition"]).toBe('attachment; filename="carcare-expenses.pdf"');
    const bytes = await pdf.body();
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    expect(bytes.subarray(-20).toString()).toContain("%%EOF");

    for (const kind of ["maintenance", "repairs", "mechanics", "parts", "odometer"]) {
      expect((await page.request.get(`/api/reports/xlsx?kind=${kind}&locale=en`)).status(), kind).toBe(200);
    }
  } finally {
    await other.close();
  }
});
