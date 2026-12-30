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
    <section id="odometer" className="space-y-4 rounded-xl bg-white p-5">
      <h2 className="font-bold">{t("mileageHistory")}</h2>
      <OdometerForm id={vehicleId} currentMileage={mileage} />
      {records.length ? (
        <ol className="divide-y divide-slate-200">
          {records.map((record) => (
            <li key={record.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
              <strong>{number.format(record.mileage)} {t("km")}</strong>
              <time dateTime={record.recordedAt.toISOString()}>{date.format(record.recordedAt)}</time>
            </li>
          ))}
        </ol>
      ) : <p className="text-sm text-slate-600">{t("noMileage")}</p>}
    </section>
  );
}
