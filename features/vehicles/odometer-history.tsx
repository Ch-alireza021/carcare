import { Gauge } from "lucide-react";
import { WorkspaceSectionTitle } from "@/components/workspace-section-title";
import { SearchableRecords, type ListSearch } from "@/components/searchable-records";
import { getTranslations } from "next-intl/server";
import { readPreferences } from "@/features/settings/server/preferences";
import { readOdometerHistory } from "./server/odometer";
import { OdometerForm } from "./odometer-form";

export async function OdometerHistory({ userId, vehicleId, locale, mileage, search }: { search?: ListSearch;
  userId: string; vehicleId: string; locale: "fa" | "en"; mileage: number;
}) {
  const [t, records, preferences] = await Promise.all([
    getTranslations("ui"),
    readOdometerHistory(userId, vehicleId),
    readPreferences(userId, locale),
  ]);
  const number = new Intl.NumberFormat(locale);
  const timeZone = locale === "fa" ? "Asia/Tehran" : "UTC";
  const isoDate = new Intl.DateTimeFormat("sv-SE", { timeZone });
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    calendar: preferences.calendar === "jalali" ? "persian" : "gregory",
    timeZone,
  });

  return (
    <section id="odometer" className="space-y-5 workspace-panel p-5 sm:p-6">
      <WorkspaceSectionTitle icon={Gauge}>{t("mileageHistory")}</WorkspaceSectionTitle>
      <OdometerForm id={vehicleId} currentMileage={mileage} />
      <SearchableRecords records={records} search={search}
        day={(record) => isoDate.format(record.recordedAt)}
        keywords={(record) => [record.mileage, record.recordedAt.toISOString(), date.format(record.recordedAt)]}
        empty={<p className="text-sm text-slate-600">{t("noMileage")}</p>}>
        {(visible) => <ol className="divide-y divide-slate-200">
          {visible.map((record) => (
            <li key={record.id} className="flex flex-wrap justify-between gap-2 py-4 text-sm">
              <strong>{number.format(record.mileage)} {t("km")}</strong>
              <time className="text-slate-600" dateTime={record.recordedAt.toISOString()}>{date.format(record.recordedAt)}</time>
            </li>
          ))}
        </ol>}
      </SearchableRecords>
    </section>
  );
}
