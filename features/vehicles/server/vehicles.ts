import "server-only";
import { and, desc, eq, getTableColumns, isNull } from "drizzle-orm";
import type { z } from "zod";
import { getDatabase } from "@/server/db";
import { maintenanceRecords, vehicleOdometerLogs, vehicles } from "@/server/db/schema";
import type { newVehicleSchema, vehicleValuesSchema } from "../validation";

export function activeVehicles(userId: string) {
  return and(eq(vehicles.userId, userId), isNull(vehicles.deletedAt));
}

function ownedVehicle(userId: string, id: string) {
  return and(activeVehicles(userId), eq(vehicles.id, id));
}

export function listVehicles(userId: string) {
  return getDatabase().select().from(vehicles).where(activeVehicles(userId)).orderBy(desc(vehicles.createdAt));
}

export function listGarageVehicles(userId: string) {
  const db = getDatabase();
  return db.select({
    ...getTableColumns(vehicles),
    serviceCount: db.$count(maintenanceRecords, and(eq(maintenanceRecords.vehicleId, vehicles.id),
      eq(maintenanceRecords.userId, userId), isNull(maintenanceRecords.deletedAt))),
  }).from(vehicles).where(activeVehicles(userId)).orderBy(desc(vehicles.createdAt), desc(vehicles.id));
}

export async function readVehicle(userId: string, id: string) {
  const [vehicle] = await getDatabase().select().from(vehicles).where(ownedVehicle(userId, id)).limit(1);
  return vehicle ?? null;
}

export function createVehicle(userId: string, values: z.infer<typeof newVehicleSchema>) {
  return getDatabase().transaction(async (transaction) => {
    const [vehicle] = await transaction.insert(vehicles).values({ ...values, userId })
      .returning({ id: vehicles.id });
    await transaction.insert(vehicleOdometerLogs).values({
      userId,
      vehicleId: vehicle.id,
      mileage: values.currentMileage,
    });
    return vehicle;
  });
}

export async function updateVehicle(userId: string, id: string, values: z.infer<typeof vehicleValuesSchema>) {
  const [vehicle] = await getDatabase().update(vehicles).set(values)
    .where(ownedVehicle(userId, id)).returning({ id: vehicles.id });
  return vehicle ?? null;
}

export async function removeVehicle(userId: string, id: string) {
  const [vehicle] = await getDatabase().update(vehicles).set({ deletedAt: new Date() })
    .where(ownedVehicle(userId, id)).returning({ id: vehicles.id });
  return vehicle ?? null;
}
