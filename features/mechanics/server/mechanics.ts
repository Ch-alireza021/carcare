import "server-only";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { getDatabase } from "@/server/db";
import { mechanicLocations, mechanics, mechanicSpecialties, specialties } from "@/server/db/schema";
import type { MechanicValues } from "../validation";

export function activeMechanics(userId: string) {
  return and(eq(mechanics.userId, userId), isNull(mechanics.deletedAt));
}

function ownedMechanic(userId: string, id: string) {
  return and(activeMechanics(userId), eq(mechanics.id, id));
}

export async function readMechanicLocation(userId: string, id: string) {
  const [location] = await getDatabase().select({
    latitude: mechanicLocations.latitude, longitude: mechanicLocations.longitude,
  }).from(mechanicLocations)
    .innerJoin(mechanics, eq(mechanics.id, mechanicLocations.mechanicId))
    .where(and(ownedMechanic(userId, id), eq(mechanicLocations.userId, userId)))
    .orderBy(asc(mechanicLocations.createdAt), asc(mechanicLocations.id)).limit(1);
  return location;
}

export async function readDirectory(userId: string) {
  const db = getDatabase();
  const firstLocation = db.select({
    address: mechanicLocations.address, latitude: mechanicLocations.latitude, longitude: mechanicLocations.longitude,
  }).from(mechanicLocations)
    .where(and(eq(mechanicLocations.userId, userId), eq(mechanicLocations.mechanicId, mechanics.id)))
    .orderBy(asc(mechanicLocations.createdAt), asc(mechanicLocations.id)).limit(1).as("first_location");
  const [records, assignments, catalog] = await Promise.all([
    db.select({
      id: mechanics.id, name: mechanics.name, phone: mechanics.phone, whatsapp: mechanics.whatsapp,
      favorite: mechanics.favorite, notes: mechanics.notes, createdAt: mechanics.createdAt,
      location: { address: firstLocation.address, latitude: firstLocation.latitude, longitude: firstLocation.longitude },
    }).from(mechanics).leftJoinLateral(firstLocation, sql`true`).where(activeMechanics(userId))
      .orderBy(desc(mechanics.favorite), asc(mechanics.name), asc(mechanics.id)),
    db.select({ id: mechanicSpecialties.mechanicId, specialty: mechanicSpecialties.specialtyId })
      .from(mechanicSpecialties).innerJoin(mechanics, eq(mechanics.id, mechanicSpecialties.mechanicId))
      .where(and(activeMechanics(userId), eq(mechanicSpecialties.userId, userId))),
    db.select({ id: specialties.id, en: specialties.nameEn, fa: specialties.nameFa })
      .from(specialties).orderBy(asc(specialties.nameEn)),
  ]);
  const byMechanic = new Map<string, string[]>();
  for (const assignment of assignments) {
    const current = byMechanic.get(assignment.id) ?? [];
    current.push(assignment.specialty);
    byMechanic.set(assignment.id, current);
  }
  return { records: records.map((record) => ({ ...record, specialties: byMechanic.get(record.id) ?? [] })), catalog };
}

export function saveMechanic(userId: string, values: MechanicValues, id?: string) {
  const { specialties: selected, location, ...contact } = values;
  return getDatabase().transaction(async (transaction) => {
    if (selected.length) {
      const known = await transaction.select({ id: specialties.id }).from(specialties).where(inArray(specialties.id, selected));
      if (known.length !== selected.length) return "invalid";
    }

    const [saved] = id
      ? await transaction.update(mechanics).set(contact).where(ownedMechanic(userId, id)).returning({ id: mechanics.id })
      : await transaction.insert(mechanics).values({ ...contact, userId }).returning({ id: mechanics.id });
    if (!saved) return "notFound";

    await transaction.delete(mechanicSpecialties)
      .where(and(eq(mechanicSpecialties.userId, userId), eq(mechanicSpecialties.mechanicId, saved.id)));
    if (selected.length) {
      await transaction.insert(mechanicSpecialties).values(selected.map((specialtyId) => ({ userId, mechanicId: saved.id, specialtyId })));
    }
    await transaction.delete(mechanicLocations)
      .where(and(eq(mechanicLocations.userId, userId), eq(mechanicLocations.mechanicId, saved.id)));
    if (location) {
      await transaction.insert(mechanicLocations).values({ ...location, userId, mechanicId: saved.id });
    }
    return saved;
  });
}

export async function removeMechanic(userId: string, id: string) {
  const [removed] = await getDatabase().update(mechanics).set({ deletedAt: new Date() })
    .where(ownedMechanic(userId, id)).returning({ id: mechanics.id });
  return Boolean(removed);
}
