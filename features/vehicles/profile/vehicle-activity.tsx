import { getTranslations } from "next-intl/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { Link } from "@/i18n/navigation";
import { readPreferences } from "@/features/settings/server/preferences";
import { ownedRepairs } from "@/features/repairs/server/repairs";
import { getDatabase } from "@/server/db";
import { maintenanceRecords, maintenanceTypes, repairOrders, vehicleOdometerLogs, vehicles } from "@/server/db/schema";
import { activeVehicles } from "../server/vehicles";
import { vehicleSectionPath } from "./sections";

async function readActivity(userId: string, vehicleId: string) {
  const db = getDatabase();
  const owned = and(activeVehicles(userId), eq(vehicles.id, vehicleId));
  const [odo, repair, service] = await Promise.all([
    db.select({ id: vehicleOdometerLogs.id, mileage: vehicleOdometerLogs.mileage, at: vehicleOdometerLogs.recordedAt })
      .from(vehicleOdometerLogs).innerJoin(vehicles, eq(vehicles.id, vehicleOdometerLogs.vehicleId))
      .where(and(owned, eq(vehicleOdometerLogs.userId, userId))).orderBy(desc(vehicleOdometerLogs.recordedAt)).limit(8),
    db.select({ id: repairOrders.id, title: repairOrders.title, day: repairOrders.openedOn })
      .from(repairOrders).innerJoin(vehicles, eq(vehicles.id, repairOrders.vehicleId))
      .where(and(owned, ownedRepairs(userId, vehicleId))).orderBy(desc(repairOrders.openedOn), desc(repairOrders.createdAt)).limit(8),
    db.select({ id: maintenanceRecords.id, day: maintenanceRecords.performedOn, en: maintenanceTypes.nameEn, fa: maintenanceTypes.nameFa })
      .from(maintenanceRecords).innerJoin(vehicles, eq(vehicles.id, maintenanceRecords.vehicleId))
      .innerJoin(maintenanceTypes, eq(maintenanceTypes.id, maintenanceRecords.typeId))
      .where(and(owned, eq(maintenanceRecords.userId, userId), isNull(maintenanceRecords.deletedAt)))
      .orderBy(desc(maintenanceRecords.performedOn), desc(maintenanceRecords.createdAt)).limit(8),
  ]);

  return [
    ...odo.map((event) => ({ ...event, section: "odometer" as const, day: event.at.toISOString().slice(0, 10) })),
    ...repair.map((event) => ({ ...event, section: "repairs" as const })),
    ...service.map((event) => ({ ...event, section: "maintenance" as const })),
  ].sort((first, second) => second.day.localeCompare(first.day)).slice(0, 8);
}

export async function VehicleActivity({ userId, vehicleId, locale }: { userId: string; vehicleId: string; locale: "fa" | "en" }) {
  const [t, nav, events, preferences] = await Promise.all([
    getTranslations("ui"), getTranslations("nav"), readActivity(userId, vehicleId), readPreferences(userId, locale),
  ]);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", calendar: preferences.calendar === "jalali" ? "persian" : "gregory", timeZone: "UTC",
  });
  const number = new Intl.NumberFormat(locale);

  return (
    <section aria-label={t("vehicleActivity")} className="space-y-3 rounded-xl bg-white p-5">
      <h2 className="font-bold">{t("vehicleActivity")}</h2>
      {!events.length && <p className="text-sm text-slate-600">{t("noVehicleActivity")}</p>}
      <ol className="divide-y divide-slate-200">
        {events.map((event) => (
          <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm">
            <Link href={vehicleSectionPath(vehicleId, event.section)} className="underline underline-offset-2">
              {event.section === "odometer" ? t("mileageHistory") : nav(event.section)}
              {" · "}
              {event.section === "odometer" ? `${number.format(event.mileage)} ${t("km")}`
                : event.section === "repairs" ? event.title : event[locale]}
            </Link>
            <time dateTime={event.day} className="text-slate-600">{date.format(new Date(`${event.day}T00:00:00Z`))}</time>
          </li>
        ))}
      </ol>
    </section>
  );
}
