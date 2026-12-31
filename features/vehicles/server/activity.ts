import "server-only";

import { and, count, desc, eq, gte, isNull, lte, sql } from "drizzle-orm";
import { unionAll } from "drizzle-orm/pg-core";
import { ownedRepairs } from "@/features/repairs/server/repairs";
import { getDatabase } from "@/server/db";
import { maintenanceRecords, maintenanceTypes, repairOrders, vehicleOdometerLogs, vehicles } from "@/server/db/schema";
import { activityPageSize, type ActivityFilters, type activityKinds } from "../profile/activity-filters";
import { activeVehicles } from "./vehicles";

type ActivityKind = (typeof activityKinds)[number];
const localizedCharacters = "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩يك";
const normalizedCharacters = "01234567890123456789یک";

export async function listVehicleActivity(userId: string, vehicleId: string, filters: ActivityFilters) {
  const db = getDatabase();
  const owned = and(activeVehicles(userId), eq(vehicles.id, vehicleId));
  const odometer = db.select({
    id: vehicleOdometerLogs.id,
    day: sql<string>`(${vehicleOdometerLogs.recordedAt} at time zone 'UTC')::date`.as("activity_day"),
    kind: sql<ActivityKind>`'odometer'::text`.as("activity_kind"),
    en: sql<string>`${vehicleOdometerLogs.mileage}::text`.as("title_en"),
    fa: sql<string>`${vehicleOdometerLogs.mileage}::text`.as("title_fa"),
  }).from(vehicleOdometerLogs).innerJoin(vehicles, eq(vehicles.id, vehicleOdometerLogs.vehicleId))
    .where(and(owned, eq(vehicleOdometerLogs.userId, userId)));

  const repairs = db.select({
    id: repairOrders.id,
    day: repairOrders.openedOn,
    kind: sql<ActivityKind>`'repairs'::text`,
    en: repairOrders.title,
    fa: repairOrders.title,
  }).from(repairOrders).innerJoin(vehicles, eq(vehicles.id, repairOrders.vehicleId))
    .where(and(owned, ownedRepairs(userId, vehicleId)));

  const maintenance = db.select({
    id: maintenanceRecords.id,
    day: maintenanceRecords.performedOn,
    kind: sql<ActivityKind>`'maintenance'::text`,
    en: sql<string>`coalesce(${maintenanceRecords.customName}, ${maintenanceTypes.nameEn})`,
    fa: sql<string>`coalesce(${maintenanceRecords.customName}, ${maintenanceTypes.nameFa})`,
  }).from(maintenanceRecords).innerJoin(vehicles, eq(vehicles.id, maintenanceRecords.vehicleId))
    .leftJoin(maintenanceTypes, eq(maintenanceTypes.id, maintenanceRecords.typeId))
    .where(and(owned, eq(maintenanceRecords.userId, userId), isNull(maintenanceRecords.deletedAt)));

  const activity = unionAll(odometer, repairs, maintenance).as("activity");
  const normalized = sql<string>`translate(lower(${filters.q}), ${localizedCharacters}, ${normalizedCharacters})`;
  const scope = and(
    filters.from ? gte(activity.day, filters.from) : undefined,
    filters.to ? lte(activity.day, filters.to) : undefined,
    filters.kind ? eq(activity.kind, filters.kind) : undefined,
    filters.q ? sql`(
      strpos(translate(lower(${activity.en}), ${localizedCharacters}, ${normalizedCharacters}), ${normalized}) > 0
      or strpos(translate(lower(${activity.fa}), ${localizedCharacters}, ${normalizedCharacters}), ${normalized}) > 0
      or (${activity.kind} = 'odometer' and strpos(${activity.en}, translate(${normalized}, ',٬', '')) > 0
        and translate(${normalized}, ',٬', '') ~ '^[0-9]+$')
    )` : undefined,
  );
  const [{ total }] = await db.select({ total: count() }).from(activity).where(scope);
  const pages = Math.max(1, Math.ceil(total / activityPageSize));
  const page = Math.min(filters.page, pages);
  const events = total ? await db.select({
    id: activity.id,
    day: sql<string>`to_char(${activity.day}, 'YYYY-MM-DD')`,
    kind: activity.kind,
    en: activity.en,
    fa: activity.fa,
  }).from(activity).where(scope).orderBy(desc(activity.day), activity.kind, desc(activity.id))
    .limit(activityPageSize).offset((page - 1) * activityPageSize) : [];
  return { events, page, pages };
}
