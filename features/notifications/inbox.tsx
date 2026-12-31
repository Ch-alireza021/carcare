import { Bell } from "lucide-react";
import { WorkspaceSectionTitle } from "@/components/workspace-section-title";
import { SearchableRecords, type ListSearch } from "@/components/searchable-records";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { readPreferences } from "@/features/settings/server/preferences";
import { vehicleSectionPath } from "@/features/vehicles/profile/sections";
import { ReadNotificationButton } from "./read-button";
import { readInbox } from "./server/inbox";

const sections = { service: "maintenance", document: "documents", part: "parts" } as const;

export async function NotificationInbox({ userId, search }: { search?: ListSearch; userId: string }) {
  const locale = await getLocale();
  const [t, list, records, preferences] = await Promise.all([
    getTranslations("notifications"), getTranslations("recordList"), readInbox(userId), readPreferences(userId, locale === "fa" ? "fa" : "en"),
  ]);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", calendar: preferences.calendar === "jalali" ? "persian" : "gregory", timeZone: "UTC",
  });
  const number = new Intl.NumberFormat(locale);

  return (
    <SearchableRecords records={records} search={search}
      day={(record) => record.dueOn}
      category={{ label: list("type"), options: (["service", "document", "part"] as const).map((value) => ({ value, label: t(value) })),
        values: (record) => [record.source] }}
      keywords={(record) => [record.labelFa, record.labelEn, record.vehicle, t(record.source), t(record.status), record.dueOn, record.dueMileage]}
      empty={<p className="workspace-panel p-5">{t("empty")}</p>}>
      {(visible) => <ul className="space-y-3">
        {visible.map((record) => (
          <li key={record.id} className="space-y-2 workspace-panel p-5">
            <div className="flex flex-wrap justify-between gap-2">
              <WorkspaceSectionTitle icon={Bell}>{locale === "fa" ? record.labelFa : record.labelEn}</WorkspaceSectionTitle>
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
      </ul>}
    </SearchableRecords>
  );
}
