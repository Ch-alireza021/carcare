import { Bell, CalendarDays, ClipboardList } from "lucide-react";
import { WorkspaceSectionTitle } from "@/components/workspace-section-title";
import { SearchableRecords, type ListSearch } from "@/components/searchable-records";
import { RecordDialog } from "@/components/record-dialog";
import { getLocale, getTranslations } from "next-intl/server";
import { readPreferences } from "@/features/settings/server/preferences";
import { dueStatus } from "./due";
import { MaintenanceForm } from "./maintenance-form";
import { readMaintenance } from "./server/maintenance";

export async function VehicleMaintenance({ userId, vehicleId, mileage, search }: { search?: ListSearch; userId: string; vehicleId: string; mileage: number }) {
  const locale = await getLocale();
  const [t, preferences, data] = await Promise.all([
    getTranslations("maintenance"),
    readPreferences(userId, locale === "en" ? "en" : "fa"),
    readMaintenance(userId, vehicleId),
  ]);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", calendar: preferences.calendar === "jalali" ? "persian" : "gregory", timeZone: "UTC",
  });
  const number = new Intl.NumberFormat(locale);
  const today = new Date().toISOString().slice(0, 10);
  const types = data.types.map((type) => ({ id: type.id, name: locale === "fa" ? type.nameFa : type.nameEn }));
  const names = new Map(types.map(({ id, name }) => [id, name]));
  const serviceOptions = types.map(({ id, name }) => ({ value: id, label: name }));
  const formatDate = (day: string) => date.format(new Date(`${day}T00:00:00Z`));

  return (
    <div className="space-y-4">
      <RecordDialog action="add" label={t("add")}>
        <MaintenanceForm vehicleId={vehicleId} today={today} mileage={mileage} types={types} />
      </RecordDialog>
      <section aria-label={t("reminders")} className="workspace-panel space-y-3 p-5">
        <WorkspaceSectionTitle icon={Bell}>{t("reminders")}</WorkspaceSectionTitle>
        <SearchableRecords records={data.schedules} search={search} scope="reminders" label={t("reminders")}
          day={(schedule) => schedule.dueOn}
          category={{ label: t("type"), options: serviceOptions, values: (schedule) => [schedule.typeId] }}
          keywords={(schedule) => [names.get(schedule.typeId), schedule.dueOn, schedule.dueOn ? formatDate(schedule.dueOn) : null, schedule.dueMileage, t(dueStatus(schedule, today, mileage))]}
          empty={<p className="mt-2 text-sm text-slate-600">{t("noReminders")}</p>}>
          {(visible) => (
          <ul className="divide-y divide-slate-200">
            {visible.map((schedule) => {
              const status = dueStatus(schedule, today, mileage);
              return (
                <li key={schedule.id} className="space-y-1 py-3 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <strong>{names.get(schedule.typeId)}</strong>
                    <span className={status === "overdue" ? "font-semibold text-red-800" : "text-slate-700"}>{t(status)}</span>
                  </div>
                  {schedule.dueOn && <p>{t("dueOn", { date: formatDate(schedule.dueOn) })}</p>}
                  {schedule.dueMileage !== null && <p>{t("dueMileage", { mileage: number.format(schedule.dueMileage) })}</p>}
                </li>
              );
            })}
          </ul>
          )}
        </SearchableRecords>
      </section>
      <section aria-label={t("history")} className="space-y-3">
        <WorkspaceSectionTitle icon={ClipboardList}>{t("history")}</WorkspaceSectionTitle>
        <SearchableRecords records={data.history} search={search}
          day={(record) => record.performedOn}
          category={{ label: t("type"), options: [...serviceOptions, { value: "other", label: t("other") }],
            values: (record) => [record.typeId ?? "other"] }}
          keywords={(record) => [record.typeId ? names.get(record.typeId) : record.customName, record.notes, record.performedOn, formatDate(record.performedOn), record.mileage]}
          empty={<p className="workspace-panel p-5">{t("empty")}</p>}>
          {(visible) => <div className="space-y-3">
            {visible.map((record) => (
              <article key={record.id} className="space-y-2 workspace-panel p-5">
                <WorkspaceSectionTitle as="h3" icon={CalendarDays}>{record.typeId ? names.get(record.typeId) : record.customName}</WorkspaceSectionTitle>
                <time dateTime={record.performedOn} className="text-sm">{formatDate(record.performedOn)}</time>
                {record.mileage !== null && <p className="text-sm">{t("reading", { mileage: number.format(record.mileage) })}</p>}
                {record.notes && <p className="whitespace-pre-wrap break-words text-sm">{record.notes}</p>}
                <RecordDialog action="edit" label={t("edit")}>
                  <MaintenanceForm vehicleId={vehicleId} today={today} mileage={mileage} types={types} record={record} />
                </RecordDialog>
              </article>
            ))}
          </div>}
        </SearchableRecords>
      </section>
    </div>
  );
}
