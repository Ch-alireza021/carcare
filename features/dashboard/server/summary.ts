import "server-only";
import { and, count, desc, eq, gte, isNotNull, isNull, lt, lte, or, sql, sum } from "drizzle-orm";
import { getDatabase } from "@/server/db";
import { expenses, maintenanceSchedules, mechanics, repairOrders, vehicleDocuments, vehicles } from "@/server/db/schema";
import { activeVehicles } from "@/features/vehicles/server/vehicles";
import { addDays, upcomingDays, upcomingKm } from "@/features/maintenance/due";

export async function readDashboard(userId: string) {
  const db = getDatabase();
  const today = new Date();
  const from = today.toISOString().slice(0, 10);
  const until = addDays(from, upcomingDays);
  const isOverdue = or(
    lt(maintenanceSchedules.dueOn, from),
    lt(maintenanceSchedules.dueMileage, vehicles.currentMileage),
  );
  const isUpcoming = or(
    and(gte(maintenanceSchedules.dueOn, from), lte(maintenanceSchedules.dueOn, until)),
    and(gte(maintenanceSchedules.dueMileage, vehicles.currentMileage),
      lte(maintenanceSchedules.dueMileage, sql<number>`${vehicles.currentMileage}::bigint + ${upcomingKm}`)),
  );
  const activeExpense = and(eq(expenses.userId, userId), isNull(expenses.deletedAt));
  const recentMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5, 1)).toISOString().slice(0, 10);

  const [vehicleCount, repairs, maintenance, totals, months, documents, favorites, recent, recentRepairs] = await Promise.all([
    db.select({ value: count() }).from(vehicles).where(activeVehicles(userId)),
    db.select({ value: count() }).from(repairOrders).innerJoin(vehicles, eq(vehicles.id, repairOrders.vehicleId))
      .where(and(activeVehicles(userId), isNull(repairOrders.deletedAt))),
    db.select({
      overdue: sql<number>`count(*) filter (where ${isOverdue})::int`,
      upcoming: sql<number>`count(*) filter (where ${isUpcoming} and not coalesce(${isOverdue}, false))::int`,
    }).from(maintenanceSchedules).innerJoin(vehicles, eq(vehicles.id, maintenanceSchedules.vehicleId))
      .where(and(activeVehicles(userId), isNull(maintenanceSchedules.deletedAt))),
    db.select({ total: sum(expenses.amountRials) }).from(expenses).where(activeExpense),
    db.select({
      month: sql<string>`to_char(${expenses.occurredOn}, 'YYYY-MM')`,
      total: sum(expenses.amountRials),
    }).from(expenses).where(and(activeExpense, gte(expenses.occurredOn, recentMonth), lte(expenses.occurredOn, from)))
      .groupBy(sql`to_char(${expenses.occurredOn}, 'YYYY-MM')`)
      .orderBy(sql`to_char(${expenses.occurredOn}, 'YYYY-MM')`),
    db.select({ value: count() }).from(vehicleDocuments).innerJoin(vehicles, eq(vehicles.id, vehicleDocuments.vehicleId))
      .where(and(activeVehicles(userId), isNull(vehicleDocuments.deletedAt), isNotNull(vehicleDocuments.expiresOn), lte(vehicleDocuments.expiresOn, until))),
    db.select({ value: count() }).from(mechanics)
      .where(and(eq(mechanics.userId, userId), isNull(mechanics.deletedAt), eq(mechanics.favorite, true))),
    db.select({ id: vehicles.id, name: vehicles.name, mileage: vehicles.currentMileage, photoKey: vehicles.photoKey })
      .from(vehicles).where(activeVehicles(userId)).orderBy(desc(vehicles.updatedAt)).limit(5),
    db.select({ id: repairOrders.id, title: repairOrders.title, vehicle: vehicles.name, vehicleId: vehicles.id, openedOn: repairOrders.openedOn })
      .from(repairOrders).innerJoin(vehicles, eq(vehicles.id, repairOrders.vehicleId))
      .where(and(activeVehicles(userId), isNull(repairOrders.deletedAt)))
      .orderBy(desc(repairOrders.openedOn), desc(repairOrders.createdAt)).limit(5),
  ]);

  return {
    vehicleCount: vehicleCount[0].value,
    repairs: repairs[0].value,
    overdue: maintenance[0].overdue,
    upcoming: maintenance[0].upcoming,
    totalRials: BigInt(totals[0].total ?? 0),
    months: months.map(({ month, total }) => ({ month, totalRials: BigInt(total ?? 0) })),
    documents: documents[0].value,
    favorites: favorites[0].value,
    recent,
    recentRepairs,
  };
}
