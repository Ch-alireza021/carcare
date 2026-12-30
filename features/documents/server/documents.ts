import "server-only";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { activeVehicles } from "@/features/vehicles/server/vehicles";
import { getDatabase } from "@/server/db";
import { attachments, vehicleDocuments, vehicles } from "@/server/db/schema";
import type { DocumentValues } from "../validation";

export function ownedDocuments(userId: string, vehicleId: string) {
  return and(eq(vehicleDocuments.userId, userId), eq(vehicleDocuments.vehicleId, vehicleId), isNull(vehicleDocuments.deletedAt));
}

export function readVehicleDocuments(userId: string, vehicleId: string) {
  const db = getDatabase();
  const attachment = db.select({ id: attachments.id, mime: attachments.mimeType }).from(attachments)
    .where(and(eq(attachments.userId, userId), eq(attachments.vehicleDocumentId, vehicleDocuments.id), isNull(attachments.deletedAt)))
    .orderBy(desc(attachments.createdAt)).limit(1).as("document_attachment");
  return db.select({
    id: vehicleDocuments.id, title: vehicleDocuments.title, kind: vehicleDocuments.kind, expiresOn: vehicleDocuments.expiresOn,
    attachment: { id: attachment.id, mime: attachment.mime },
  }).from(vehicleDocuments).innerJoin(vehicles, eq(vehicles.id, vehicleDocuments.vehicleId))
    .leftJoinLateral(attachment, sql`true`)
    .where(and(activeVehicles(userId), ownedDocuments(userId, vehicleId)))
    .orderBy(sql`${vehicleDocuments.expiresOn} asc nulls last`, asc(vehicleDocuments.title), asc(vehicleDocuments.id));
}

export async function saveVehicleDocument(userId: string, vehicleId: string, input: DocumentValues, id?: string) {
  return getDatabase().transaction(async (transaction) => {
    const [active] = await transaction.select({ id: vehicles.id }).from(vehicles)
      .where(and(activeVehicles(userId), eq(vehicles.id, vehicleId))).for("update");
    if (!active) return null;

    const [document] = id
      ? await transaction.update(vehicleDocuments).set(input).where(and(ownedDocuments(userId, vehicleId), eq(vehicleDocuments.id, id)))
        .returning({ id: vehicleDocuments.id })
      : await transaction.insert(vehicleDocuments).values({ ...input, userId, vehicleId }).returning({ id: vehicleDocuments.id });
    return document ?? null;
  });
}

export async function removeVehicleDocument(userId: string, vehicleId: string, id: string) {
  const [document] = await getDatabase().update(vehicleDocuments).set({ deletedAt: new Date() })
    .where(and(ownedDocuments(userId, vehicleId), eq(vehicleDocuments.id, id))).returning({ id: vehicleDocuments.id });
  return Boolean(document);
}
