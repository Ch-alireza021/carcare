import "server-only";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { getDatabase } from "@/server/db";
import { repairDetails, repairOrders, vehicles } from "@/server/db/schema";
import { activeVehicles } from "@/features/vehicles/server/vehicles";
import type { RepairValues } from "../validation";

export function ownedRepairs(userId: string, vehicleId: string) {
  return and(eq(repairOrders.userId, userId), eq(repairOrders.vehicleId, vehicleId), isNull(repairOrders.deletedAt));
}

export function listRepairs(userId: string, vehicleId: string) {
  const db = getDatabase();
  const firstDetail = db.select({ description: repairDetails.description, amountRials: repairDetails.amountRials })
    .from(repairDetails)
    .where(and(eq(repairDetails.userId, userId), eq(repairDetails.repairOrderId, repairOrders.id)))
    .orderBy(asc(repairDetails.createdAt), asc(repairDetails.id)).limit(1).as("first_detail");

  return db.select({
    id: repairOrders.id, title: repairOrders.title, status: repairOrders.status,
    openedOn: repairOrders.openedOn, completedOn: repairOrders.completedOn,
    description: firstDetail.description, amountRials: firstDetail.amountRials,
  }).from(repairOrders)
    .innerJoin(vehicles, eq(vehicles.id, repairOrders.vehicleId))
    .leftJoinLateral(firstDetail, sql`true`)
    .where(and(ownedRepairs(userId, vehicleId), activeVehicles(userId)))
    .orderBy(desc(repairOrders.openedOn), desc(repairOrders.createdAt), desc(repairOrders.id));
}

export function saveRepair(userId: string, vehicleId: string, input: RepairValues, repairId?: string) {
  const { description, amountRials, ...order } = input;
  const detail = { description, amountRials: amountRials === null ? null : BigInt(amountRials) };

  return getDatabase().transaction(async (transaction) => {
    const [vehicle] = await transaction.select({ id: vehicles.id }).from(vehicles)
      .where(and(activeVehicles(userId), eq(vehicles.id, vehicleId))).for("update");
    if (!vehicle) return null;

    if (!repairId) {
      const [created] = await transaction.insert(repairOrders)
        .values({ userId, vehicleId, ...order }).returning({ id: repairOrders.id });
      await transaction.insert(repairDetails).values({ ...detail, userId, repairOrderId: created.id });
      return created;
    }

    const [updated] = await transaction.update(repairOrders).set(order)
      .where(and(ownedRepairs(userId, vehicleId), eq(repairOrders.id, repairId)))
      .returning({ id: repairOrders.id });
    if (!updated) return null;

    const [primary] = await transaction.select({ id: repairDetails.id }).from(repairDetails)
      .where(and(eq(repairDetails.userId, userId), eq(repairDetails.repairOrderId, repairId)))
      .orderBy(asc(repairDetails.createdAt), asc(repairDetails.id)).limit(1);

    if (primary) {
      await transaction.update(repairDetails).set(detail)
        .where(and(eq(repairDetails.userId, userId), eq(repairDetails.id, primary.id)));
    } else {
      await transaction.insert(repairDetails).values({ ...detail, userId, repairOrderId: repairId });
    }

    return updated;
  });
}

export async function deleteRepair(userId: string, vehicleId: string, repairId: string) {
  const [repair] = await getDatabase().update(repairOrders).set({ deletedAt: new Date() })
    .where(and(ownedRepairs(userId, vehicleId), eq(repairOrders.id, repairId)))
    .returning({ id: repairOrders.id });
  return repair ?? null;
}
