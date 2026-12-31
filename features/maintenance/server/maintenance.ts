import "server-only";
import { and, asc, desc, eq, inArray, isNotNull, isNull, lte } from "drizzle-orm";
import { getDatabase } from "@/server/db";
import { maintenanceRecords, maintenanceSchedules, maintenanceTypes, serviceReminders, vehicles } from "@/server/db/schema";
import { activeVehicles } from "@/features/vehicles/server/vehicles";
import { maximumMileage } from "@/features/vehicles/validation";
import { addDays } from "../due";
import type { MaintenanceCreateValues, MaintenanceValues } from "../validation";

export async function readMaintenance(userId: string, vehicleId: string) {
  const db = getDatabase();
  const [types, history, schedules] = await Promise.all([
    db.select().from(maintenanceTypes).orderBy(asc(maintenanceTypes.nameEn)),
    db.select({
      id: maintenanceRecords.id, typeId: maintenanceRecords.typeId, performedOn: maintenanceRecords.performedOn,
      mileage: maintenanceRecords.mileage, notes: maintenanceRecords.notes, customName: maintenanceRecords.customName,
    }).from(maintenanceRecords).innerJoin(vehicles, eq(vehicles.id, maintenanceRecords.vehicleId))
      .where(and(activeVehicles(userId), eq(maintenanceRecords.userId, userId), eq(maintenanceRecords.vehicleId, vehicleId), isNull(maintenanceRecords.deletedAt)))
      .orderBy(desc(maintenanceRecords.performedOn), desc(maintenanceRecords.createdAt), desc(maintenanceRecords.id)),
    db.select({
      id: maintenanceSchedules.id, typeId: maintenanceSchedules.typeId, dueOn: serviceReminders.dueOn,
      dueMileage: serviceReminders.dueMileage,
    }).from(maintenanceSchedules).innerJoin(vehicles, eq(vehicles.id, maintenanceSchedules.vehicleId))
      .innerJoin(serviceReminders, and(eq(serviceReminders.maintenanceScheduleId, maintenanceSchedules.id),
        eq(serviceReminders.userId, userId), isNull(serviceReminders.dismissedAt)))
      .where(and(activeVehicles(userId), eq(maintenanceSchedules.userId, userId), eq(maintenanceSchedules.vehicleId, vehicleId), isNull(maintenanceSchedules.deletedAt)))
      .orderBy(asc(maintenanceSchedules.typeId)),
  ]);
  return { types, history, schedules };
}

type MaintenanceChange =
  | { kind: "save"; input: MaintenanceValues; recordId?: string }
  | { kind: "delete"; recordId: string };

type Transaction = Parameters<Parameters<ReturnType<typeof getDatabase>["transaction"]>[0]>[0];
const invalidBatch = new Error("Invalid maintenance batch");

export async function createMaintenance(userId: string, vehicleId: string, input: MaintenanceCreateValues) {
  const { typeIds, customName, ...details } = input;
  try {
    return await getDatabase().transaction(async (transaction) => {
      if (!(await lockVehicle(transaction, userId, vehicleId))) return "notFound";
      for (const typeId of typeIds) {
        const result = await applyChange(transaction, userId, vehicleId, { kind: "save", input: { ...details, typeId } });
        if (result !== "recorded") throw invalidBatch;
      }
      if (customName !== null) {
        await applyChange(transaction, userId, vehicleId, {
          kind: "save",
          input: { ...details, typeId: null, customName, scheduleMode: "keep", intervalDays: null, intervalKm: null },
        });
      }
      return "recorded";
    });
  } catch (error) {
    if (error === invalidBatch) return "invalid";
    throw error;
  }
}

async function lockVehicle(transaction: Transaction, userId: string, vehicleId: string) {
  const [vehicle] = await transaction.select({ id: vehicles.id }).from(vehicles)
    .where(and(activeVehicles(userId), eq(vehicles.id, vehicleId))).for("update");
  return vehicle;
}

export function changeMaintenance(userId: string, vehicleId: string, change: MaintenanceChange) {
  return getDatabase().transaction(async (transaction) => {
    if (!(await lockVehicle(transaction, userId, vehicleId))) return "notFound";
    return applyChange(transaction, userId, vehicleId, change);
  });
}

async function applyChange(transaction: Transaction, userId: string, vehicleId: string, change: MaintenanceChange) {
  const recordId = change.recordId;
  const recordsScope = and(eq(maintenanceRecords.userId, userId), eq(maintenanceRecords.vehicleId, vehicleId),
    isNull(maintenanceRecords.deletedAt));
  const [existing] = recordId ? await transaction.select({ typeId: maintenanceRecords.typeId })
    .from(maintenanceRecords).where(and(recordsScope, eq(maintenanceRecords.id, recordId))).limit(1) : [];
  if (recordId && !existing) return "notFound";

  const typeId = change.kind === "save" ? change.input.typeId : existing?.typeId;
  if (existing && existing.typeId !== typeId) return "invalid";
  if (typeId === null) {
    if (change.kind === "delete") {
      await transaction.update(maintenanceRecords).set({ deletedAt: new Date() })
        .where(and(recordsScope, eq(maintenanceRecords.id, change.recordId)));
    } else {
      const { performedOn, mileage, notes, customName } = change.input;
      if (recordId) {
        await transaction.update(maintenanceRecords).set({ performedOn, mileage, notes, customName })
          .where(and(recordsScope, eq(maintenanceRecords.id, recordId)));
      } else {
        await transaction.insert(maintenanceRecords).values({ performedOn, mileage, notes, customName, userId, vehicleId });
      }
    }
    return "recorded";
  }
  if (!typeId) return "notFound";
  const [type] = await transaction.select({ id: maintenanceTypes.id }).from(maintenanceTypes)
    .where(eq(maintenanceTypes.id, typeId)).limit(1);
  if (!type) return "invalid";

  const scheduleScope = and(eq(maintenanceSchedules.userId, userId), eq(maintenanceSchedules.vehicleId, vehicleId),
    eq(maintenanceSchedules.typeId, typeId), isNull(maintenanceSchedules.deletedAt));
  const [current] = await transaction.select().from(maintenanceSchedules).where(scheduleScope)
    .orderBy(desc(maintenanceSchedules.createdAt)).limit(1);

  const configuration = change.kind === "save" && change.input.scheduleMode !== "keep"
    ? { days: change.input.intervalDays, km: change.input.intervalKm }
    : { days: current?.intervalDays ?? null, km: current?.intervalKm ?? null };

  if (change.kind === "save") {
    const { performedOn, mileage, notes } = change.input;
    if (configuration.km !== null && (mileage === null || mileage + configuration.km > maximumMileage)) {
      return "invalid";
    }
    if (recordId) {
      await transaction.update(maintenanceRecords).set({ performedOn, mileage, notes })
        .where(and(recordsScope, eq(maintenanceRecords.id, recordId)));
    } else {
      await transaction.insert(maintenanceRecords).values({ performedOn, mileage, notes, typeId, userId, vehicleId });
    }
  } else {
    await transaction.update(maintenanceRecords).set({ deletedAt: new Date() })
      .where(and(recordsScope, eq(maintenanceRecords.id, change.recordId)));
  }

  const [latest] = await transaction.select({
    day: maintenanceRecords.performedOn, mileage: maintenanceRecords.mileage,
  }).from(maintenanceRecords).where(and(recordsScope, eq(maintenanceRecords.typeId, typeId)))
    .orderBy(desc(maintenanceRecords.performedOn), desc(maintenanceRecords.createdAt), desc(maintenanceRecords.id)).limit(1);
  const dueOn = latest && configuration.days !== null ? addDays(latest.day, configuration.days) : null;
  const [latestMileage] = configuration.km !== null ? await transaction.select({ mileage: maintenanceRecords.mileage })
    .from(maintenanceRecords).where(and(recordsScope, eq(maintenanceRecords.typeId, typeId),
      isNotNull(maintenanceRecords.mileage), lte(maintenanceRecords.mileage, maximumMileage - configuration.km)))
    .orderBy(desc(maintenanceRecords.performedOn), desc(maintenanceRecords.createdAt), desc(maintenanceRecords.id)).limit(1) : [];
  const dueMileage = latestMileage?.mileage != null && configuration.km !== null
    ? latestMileage.mileage + configuration.km : null;

  const now = new Date();
  const previous = await transaction.update(maintenanceSchedules).set({ deletedAt: now })
    .where(scheduleScope).returning({ id: maintenanceSchedules.id });
  if (previous.length) {
    await transaction.update(serviceReminders).set({ dismissedAt: now })
      .where(and(eq(serviceReminders.userId, userId),
        inArray(serviceReminders.maintenanceScheduleId, previous.map(({ id }) => id)), isNull(serviceReminders.dismissedAt)));
  }

  if (configuration.days !== null || configuration.km !== null) {
    const [schedule] = await transaction.insert(maintenanceSchedules).values({
      userId, vehicleId, typeId, intervalDays: configuration.days, intervalKm: configuration.km, dueOn, dueMileage,
    }).returning({ id: maintenanceSchedules.id });

    if (dueOn !== null || dueMileage !== null) {
      await transaction.insert(serviceReminders).values({
        userId, maintenanceScheduleId: schedule.id, dueOn, dueMileage,
      });
    }
  }
  return "recorded";
}
