import { getLocale, getTranslations } from "next-intl/server";
import { readPreferences } from "@/features/settings/server/preferences";
import { dueStatus } from "./due";
import { MaintenanceForm } from "./maintenance-form";
import { readMaintenance } from "./server/maintenance";

export async function VehicleMaintenance({ userId, vehicleId, mileage }: { userId: string; vehicleId: string; mileage: number }) {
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
  const formatDate = (day: string) => date.format(new Date(`${day}T00:00:00Z`));

  return (
    <div className="space-y-4">
      <details className="rounded-xl bg-white p-5">
        <summary className="cursor-pointer font-bold">{t("add")}</summary>
        <div className="mt-4"><MaintenanceForm vehicleId={vehicleId} today={today} mileage={mileage} types={types} /></div>
      </details>
      <section aria-label={t("reminders")} className="rounded-xl bg-white p-5">
        <h2 className="font-bold">{t("reminders")}</h2>
        {!data.schedules.length && <p className="mt-2 text-sm text-slate-600">{t("noReminders")}</p>}
        <ul className="divide-y divide-slate-200">
          {data.schedules.map((schedule) => {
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
      </section>
      <section aria-label={t("history")} className="space-y-3">
        <h2 className="font-bold">{t("history")}</h2>
        {!data.history.length && <p className="rounded-xl bg-white p-5">{t("empty")}</p>}
        {data.history.map((record) => (
          <article key={record.id} className="space-y-2 rounded-xl bg-white p-5">
            <h3 className="font-semibold">{names.get(record.typeId)}</h3>
            <time dateTime={record.performedOn} className="text-sm">{formatDate(record.performedOn)}</time>
            {record.mileage !== null && <p className="text-sm">{t("reading", { mileage: number.format(record.mileage) })}</p>}
            {record.notes && <p className="whitespace-pre-wrap break-words text-sm">{record.notes}</p>}
            <details>
              <summary className="cursor-pointer text-sm font-semibold">{t("edit")}</summary>
              <div className="mt-3"><MaintenanceForm vehicleId={vehicleId} today={today} mileage={mileage} types={types} record={record} /></div>
            </details>
          </article>
        ))}
      </section>
    </div>
  );
}
