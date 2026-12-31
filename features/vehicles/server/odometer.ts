import "server-only";
import { and, desc, eq, lt } from "drizzle-orm";
import { getDatabase } from "@/server/db";
import { vehicleOdometerLogs, vehicles } from "@/server/db/schema";
import { activeVehicles } from "./vehicles";

export function readOdometerHistory(userId: string, vehicleId: string) {
  return getDatabase().select({
    id: vehicleOdometerLogs.id,
    mileage: vehicleOdometerLogs.mileage,
    recordedAt: vehicleOdometerLogs.recordedAt,
  }).from(vehicleOdometerLogs)
    .innerJoin(vehicles, eq(vehicles.id, vehicleOdometerLogs.vehicleId))
    .where(and(activeVehicles(userId), eq(vehicles.id, vehicleId), eq(vehicleOdometerLogs.userId, userId)))
    .orderBy(desc(vehicleOdometerLogs.mileage), desc(vehicleOdometerLogs.recordedAt), desc(vehicleOdometerLogs.id));
}

export function recordOdometer(userId: string, vehicleId: string, mileage: number) {
  return getDatabase().transaction(async (transaction) => {
    const owned = and(activeVehicles(userId), eq(vehicles.id, vehicleId));
    const [updated] = await transaction.update(vehicles).set({ currentMileage: mileage })
      .where(and(owned, lt(vehicles.currentMileage, mileage)))
      .returning({ id: vehicles.id });

    if (updated) {
      await transaction.insert(vehicleOdometerLogs).values({ userId, vehicleId, mileage });
      return "recorded";
    }

    const [vehicle] = await transaction.select({ id: vehicles.id }).from(vehicles).where(owned);
    return vehicle ? "notIncreasing" : "notFound";
  });
}
