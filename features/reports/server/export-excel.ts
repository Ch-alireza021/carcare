import "server-only";
import ExcelJS from "exceljs";
import type { ReportSheet } from "./report-data";

export async function exportExcel(report: ReportSheet) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "CarCare";
  const sheet = workbook.addWorksheet(report.title, { views: [{ state: "frozen", ySplit: 1, rightToLeft: report.locale === "fa" }] });
  sheet.columns = report.columns.map((header) => ({ header, width: 25 }));
  sheet.addRows(report.rows);
  const headings = sheet.getRow(1);
  headings.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headings.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF242F3A" } };
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: report.columns.length } };
  if (report.truncated) {
    const notice = workbook.addWorksheet("CarCare");
    notice.columns = [{ width: 72 }];
    notice.addRow([report.limitMessage]);
  }
  return new Uint8Array(await workbook.xlsx.writeBuffer());
}
