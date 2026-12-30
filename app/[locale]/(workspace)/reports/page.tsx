import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getCurrentUser } from "@/features/auth/server/session";
import { reportKindSchema, reportKinds } from "@/features/reports/report-options";
import { makeReport } from "@/features/reports/server/report-data";
import { Link } from "@/i18n/navigation";

export default async function ReportsPage({ params, searchParams }: PageProps<"/[locale]/reports">) {
  const [{ locale }, search] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const language = locale === "fa" ? "fa" : "en";
  const kind = reportKindSchema.safeParse(search.kind).data ?? "maintenance";
  const [nav, t, report] = await Promise.all([
    getTranslations("nav"), getTranslations("reports"), makeReport(user.id, kind, language),
  ]);
  const query = new URLSearchParams({ kind, locale: language });

  return (
    <div className="space-y-5">
      <PageHeading>{nav("reports")}</PageHeading>
      <nav aria-label={t("selectReport")} className="flex flex-wrap gap-2 rounded-xl bg-white p-3">
        {reportKinds.map((value) => (
          <Link key={value} href={`/reports?kind=${value}`} aria-current={value === kind ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm aria-[current=page]:bg-[var(--accent)]">
            {t(value)}
          </Link>
        ))}
      </nav>
      <section className="space-y-4 rounded-xl bg-white p-4">
        <h2 className="font-bold">{report.title}</h2>
        <div className="flex flex-wrap gap-3">
          <a className="inline-flex min-h-11 items-center rounded-lg bg-slate-100 px-3 text-sm font-semibold" href={`/api/reports/pdf?${query}`}>{t("downloadPdf")}</a>
          <a className="inline-flex min-h-11 items-center rounded-lg bg-slate-100 px-3 text-sm font-semibold" href={`/api/reports/xlsx?${query}`}>{t("downloadExcel")}</a>
        </div>
        {report.truncated && <p className="text-sm">{report.limitMessage}</p>}
        {!report.rows.length ? <p>{report.emptyMessage}</p> : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start text-sm">
              <thead><tr>{report.columns.map((column) => <th key={column} scope="col" className="border-b border-slate-200 px-3 py-2 text-start">{column}</th>)}</tr></thead>
              <tbody>
                {report.rows.slice(0, 20).map((row, index) => (
                  <tr key={index}>{row.map((cell, column) => <td key={column} className="border-b border-slate-100 px-3 py-2">{cell}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {report.rows.length > 20 && <p className="text-sm text-slate-600">{t("previewLimit")}</p>}
      </section>
    </div>
  );
}
