import "server-only";
import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import { and, eq, isNull } from "drizzle-orm";
import { getDatabase } from "@/server/db";
import { attachments, repairOrders } from "@/server/db/schema";
import { ownedRepairs } from "./repairs";

export function listRepairAttachments(userId: string, vehicleId: string) {
  return getDatabase().select({
    id: attachments.id, repairId: attachments.repairOrderId, kind: attachments.kind, fileName: attachments.fileName,
  }).from(attachments).innerJoin(repairOrders, eq(repairOrders.id, attachments.repairOrderId))
    .where(and(ownedRepairs(userId, vehicleId), eq(attachments.userId, userId), isNull(attachments.deletedAt)));
}

export async function saveRepairAttachment(userId: string, vehicleId: string, repairId: string, file: {
  kind: string; bytes: Buffer; type: string; extension: string;
}) {
  const db = getDatabase();
  const key = `repairs/${userId}/${repairId}/${randomUUID()}.${file.extension}`;
  const condition = and(ownedRepairs(userId, vehicleId), eq(repairOrders.id, repairId));
  const [existing] = await db.select({ id: repairOrders.id }).from(repairOrders).where(condition).limit(1);
  if (!existing) return false;

  await put(key, file.bytes, { access: "private", contentType: file.type });
  try {
    const saved = await db.transaction(async (transaction) => {
      const [repair] = await transaction.select({ id: repairOrders.id }).from(repairOrders)
        .where(condition).for("update");
      if (!repair) return false;
      await transaction.insert(attachments).values({
        userId, repairOrderId: repairId, storageKey: key, kind: file.kind,
        mimeType: file.type, sizeBytes: file.bytes.length, fileName: `${file.kind}.${file.extension}`,
      });
      return true;
    });
    if (saved) return true;
  } catch (error) {
    await del(key).catch(() => console.error("Could not clean up an unused repair attachment."));
    throw error;
  }

  await del(key).catch(() => console.error("Could not clean up an unused repair attachment."));
  return false;
}

export async function readRepairAttachment(userId: string, vehicleId: string, repairId: string, id: string) {
  const [file] = await getDatabase().select({
    key: attachments.storageKey, name: attachments.fileName, type: attachments.mimeType,
  }).from(attachments).innerJoin(repairOrders, eq(repairOrders.id, attachments.repairOrderId))
    .where(and(ownedRepairs(userId, vehicleId), eq(repairOrders.id, repairId), eq(attachments.id, id),
      eq(attachments.userId, userId), isNull(attachments.deletedAt))).limit(1);
  if (!file) return null;
  const blob = await get(file.key, { access: "private" });
  return blob?.statusCode === 200 ? { ...file, stream: blob.stream } : null;
}
