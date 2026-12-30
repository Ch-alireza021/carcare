import { getTranslations } from "next-intl/server";
import { readPreferences } from "@/features/settings/server/preferences";
import { readOdometerHistory } from "./server/odometer";
import { OdometerForm } from "./odometer-form";

export async function OdometerHistory({ userId, vehicleId, locale, mileage }: {
  userId: string; vehicleId: string; locale: "fa" | "en"; mileage: number;
}) {
  const [t, records, preferences] = await Promise.all([
    getTranslations("ui"),
    readOdometerHistory(userId, vehicleId),
    readPreferences(userId, locale),
  ]);
  const number = new Intl.NumberFormat(locale);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    calendar: preferences.calendar === "jalali" ? "persian" : "gregory",
    timeZone: locale === "fa" ? "Asia/Tehran" : "UTC",
  });

  return (
    <section id="odometer" className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="text-lg font-bold">{t("mileageHistory")}</h2>
      <OdometerForm id={vehicleId} currentMileage={mileage} />
      {records.length ? (
        <ol className="divide-y divide-slate-200">
          {records.map((record) => (
            <li key={record.id} className="flex flex-wrap justify-between gap-2 py-4 text-sm">
              <strong>{number.format(record.mileage)} {t("km")}</strong>
              <time className="text-slate-600" dateTime={record.recordedAt.toISOString()}>{date.format(record.recordedAt)}</time>
            </li>
          ))}
        </ol>
      ) : <p className="text-sm text-slate-600">{t("noMileage")}</p>}
    </section>
  );
}
