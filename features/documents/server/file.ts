import "server-only";
import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import { and, desc, eq, isNull } from "drizzle-orm";
import { readPhotoInput } from "@/features/vehicles/server/photo";
import { getDatabase } from "@/server/db";
import { attachments, vehicleDocuments } from "@/server/db/schema";
import { ownedDocuments } from "./documents";

type FileInput = NonNullable<Awaited<ReturnType<typeof readPhotoInput>>>;

export async function canAccessDocument(userId: string, vehicleId: string, id: string) {
  const [document] = await getDatabase().select({ id: vehicleDocuments.id }).from(vehicleDocuments)
    .where(and(ownedDocuments(userId, vehicleId), eq(vehicleDocuments.id, id))).limit(1);
  return Boolean(document);
}

async function cleanBlob(key: string) {
  await del(key).catch(() => console.error("Could not clean up an unused document file."));
}

export async function storeDocumentFile(userId: string, vehicleId: string, id: string, file: FileInput) {
  const key = `documents/${userId}/${id}/${randomUUID()}.${file.extension}`;
  await put(key, file.bytes, { access: "private", contentType: file.type });
  let previous: { key: string }[] | null;
  try {
    previous = await getDatabase().transaction(async (transaction) => {
      const [document] = await transaction.select({ id: vehicleDocuments.id }).from(vehicleDocuments)
        .where(and(ownedDocuments(userId, vehicleId), eq(vehicleDocuments.id, id))).for("update");
      if (!document) return null;
      const old = await transaction.update(attachments).set({ deletedAt: new Date() })
        .where(and(eq(attachments.userId, userId), eq(attachments.vehicleDocumentId, id), isNull(attachments.deletedAt)))
        .returning({ key: attachments.storageKey });
      await transaction.insert(attachments).values({
        userId, vehicleDocumentId: id, storageKey: key, fileName: `document.${file.extension}`,
        mimeType: file.type, sizeBytes: file.bytes.length,
      });
      return old;
    });
  } catch (error) {
    await cleanBlob(key);
    throw error;
  }
  if (!previous) {
    await cleanBlob(key);
    return false;
  }
  await Promise.all(previous.map((file) => cleanBlob(file.key)));
  return true;
}

export async function readDocumentFile(userId: string, vehicleId: string, id: string) {
  const [file] = await getDatabase().select({
    key: attachments.storageKey, name: attachments.fileName, mime: attachments.mimeType,
  }).from(attachments).innerJoin(vehicleDocuments, eq(vehicleDocuments.id, attachments.vehicleDocumentId))
    .where(and(ownedDocuments(userId, vehicleId), eq(vehicleDocuments.id, id),
      eq(attachments.userId, userId), isNull(attachments.deletedAt)))
    .orderBy(desc(attachments.createdAt)).limit(1);
  if (!file) return null;
  const blob = await get(file.key, { access: "private" });
  return blob?.statusCode === 200 ? { ...file, stream: blob.stream } : null;
}
