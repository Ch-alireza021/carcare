import { getCurrentUser } from "@/features/auth/server/session";
import { reportFormatSchema, reportKindSchema } from "@/features/reports/report-options";
import { exportExcel } from "@/features/reports/server/export-excel";
import { exportPdf } from "@/features/reports/server/export-pdf";
import { makeReport } from "@/features/reports/server/report-data";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: RouteContext<"/api/reports/[format]">) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });

  const { format } = await params;
  const file = reportFormatSchema.safeParse(format);
  if (!file.success) return new Response(null, { status: 404 });
  const query = new URL(request.url).searchParams;
  const kind = reportKindSchema.safeParse(query.get("kind") ?? "maintenance");
  if (!kind.success) return new Response(null, { status: 400 });

  const locale = query.get("locale") === "fa" ? "fa" : "en";
  const report = await makeReport(user.id, kind.data, locale);
  const bytes = file.data === "pdf" ? new Uint8Array(await exportPdf(report)) : await exportExcel(report);
  const contentType = file.data === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

  return new Response(bytes, { headers: {
    "content-type": contentType,
    "content-disposition": `attachment; filename="carcare-${kind.data}.${file.data}"`,
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
  } });
}
