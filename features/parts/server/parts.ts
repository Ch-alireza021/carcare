import "server-only";
import { and, desc, eq, isNull, ne } from "drizzle-orm";
import { ownedRepairs } from "@/features/repairs/server/repairs";
import { activeVehicles } from "@/features/vehicles/server/vehicles";
import { getDatabase } from "@/server/db";
import { repairOrders, spareParts, vehicleParts, vehicles } from "@/server/db/schema";
import type { PartValues } from "../validation";

function ownedParts(userId: string, vehicleId: string) {
  return and(eq(vehicleParts.userId, userId), eq(vehicleParts.vehicleId, vehicleId), isNull(vehicleParts.deletedAt));
}

export function readVehicleParts(userId: string, vehicleId: string) {
  return getDatabase().select({
    id: vehicleParts.id, name: spareParts.name, brand: spareParts.brand, partNumber: spareParts.partNumber,
    notes: spareParts.notes, installedOn: vehicleParts.installedOn, replacementOn: vehicleParts.replacementOn,
    replacementMileage: vehicleParts.replacementMileage, repairOrderId: repairOrders.id, repairTitle: repairOrders.title,
  }).from(vehicleParts).innerJoin(vehicles, eq(vehicles.id, vehicleParts.vehicleId))
    .innerJoin(spareParts, and(eq(spareParts.id, vehicleParts.sparePartId), eq(spareParts.userId, userId), isNull(spareParts.deletedAt)))
    .leftJoin(repairOrders, and(eq(repairOrders.id, vehicleParts.repairOrderId), ownedRepairs(userId, vehicleId)))
    .where(and(activeVehicles(userId), ownedParts(userId, vehicleId)))
    .orderBy(desc(vehicleParts.createdAt), desc(vehicleParts.id));
}

export function saveVehiclePart(userId: string, vehicleId: string, input: PartValues, id?: string) {
  const { name, brand, partNumber, notes, ...installation } = input;
  const details = { name, brand, partNumber, notes };

  return getDatabase().transaction(async (transaction) => {
    const [vehicle] = await transaction.select({ id: vehicles.id }).from(vehicles)
      .where(and(activeVehicles(userId), eq(vehicles.id, vehicleId))).for("update");
    if (!vehicle) return "notFound";

    if (installation.repairOrderId) {
      const [repair] = await transaction.select({ id: repairOrders.id }).from(repairOrders)
        .where(and(ownedRepairs(userId, vehicleId), eq(repairOrders.id, installation.repairOrderId))).for("update");
      if (!repair) return "invalid";
    }

    if (!id) {
      const [part] = await transaction.insert(spareParts).values({ ...details, userId }).returning({ id: spareParts.id });
      const [saved] = await transaction.insert(vehicleParts).values({ ...installation, userId, vehicleId, sparePartId: part.id })
        .returning({ id: vehicleParts.id });
      return saved;
    }

    const scope = and(ownedParts(userId, vehicleId), eq(vehicleParts.id, id));
    const [link] = await transaction.select({ sparePartId: vehicleParts.sparePartId }).from(vehicleParts).where(scope).for("update");
    if (!link) return "notFound";
    const [other] = await transaction.select({ id: vehicleParts.id }).from(vehicleParts).where(
      and(eq(vehicleParts.userId, userId), eq(vehicleParts.sparePartId, link.sparePartId), ne(vehicleParts.id, id), isNull(vehicleParts.deletedAt)),
    ).limit(1);

    let sparePartId = link.sparePartId;
    if (other) {
      const [part] = await transaction.insert(spareParts).values({ ...details, userId }).returning({ id: spareParts.id });
      sparePartId = part.id;
    } else {
      await transaction.update(spareParts).set(details)
        .where(and(eq(spareParts.id, sparePartId), eq(spareParts.userId, userId)));
    }

    await transaction.update(vehicleParts).set({ ...installation, sparePartId }).where(scope);
    return { id };
  });
}

export async function removeVehiclePart(userId: string, vehicleId: string, id: string) {
  const [removed] = await getDatabase().update(vehicleParts).set({ deletedAt: new Date() })
    .where(and(ownedParts(userId, vehicleId), eq(vehicleParts.id, id))).returning({ id: vehicleParts.id });
  return Boolean(removed);
}
