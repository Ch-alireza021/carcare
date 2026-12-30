import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { readPreferences } from "@/features/settings/server/preferences";
import { vehicleSectionPath } from "@/features/vehicles/profile/sections";
import { ReadNotificationButton } from "./read-button";
import { readInbox } from "./server/inbox";

const sections = { service: "maintenance", document: "documents", part: "parts" } as const;

export async function NotificationInbox({ userId }: { userId: string }) {
  const locale = await getLocale();
  const [t, records, preferences] = await Promise.all([
    getTranslations("notifications"), readInbox(userId), readPreferences(userId, locale === "fa" ? "fa" : "en"),
  ]);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", calendar: preferences.calendar === "jalali" ? "persian" : "gregory", timeZone: "UTC",
  });
  const number = new Intl.NumberFormat(locale);

  if (!records.length) return <p className="rounded-xl bg-white p-5">{t("empty")}</p>;

  return (
    <ul className="space-y-3">
      {records.map((record) => (
        <li key={record.id} className="space-y-2 rounded-xl bg-white p-5">
          <div className="flex flex-wrap justify-between gap-2">
            <h2 className="font-bold">{locale === "fa" ? record.labelFa : record.labelEn}</h2>
            <p className={record.status === "overdue" ? "font-semibold text-red-800" : "text-slate-700"}>{t(record.status)}</p>
          </div>
          <Link className="inline-flex min-h-11 items-center text-sm underline" href={vehicleSectionPath(record.vehicleId, sections[record.source])}>
            {record.vehicle} · {t(record.source)}
          </Link>
          {record.dueOn && <p className="text-sm">{t("date", { date: date.format(new Date(`${record.dueOn}T00:00:00Z`)) })}</p>}
          {record.dueMileage !== null && <p className="text-sm">{t("mileage", { count: number.format(record.dueMileage) })}</p>}
          {record.readAt ? <p className="text-sm text-slate-600">{t("read")}</p> : <ReadNotificationButton id={record.id} />}
        </li>
      ))}
    </ul>
  );
}
