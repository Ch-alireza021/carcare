import "server-only";
import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import { and, eq, isNull } from "drizzle-orm";
import { getDatabase } from "@/server/db";
import { vehiclePhotos, vehicles } from "@/server/db/schema";
import { activeVehicles } from "./vehicles";

const maxPhotoBytes = 3 * 1024 * 1024;

export function photoStorageEnabled() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || (process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN));
}

export async function readPhotoInput(request: Request, allowPdf = false) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  let length = 0;
  const parts: Uint8Array[] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxPhotoBytes) {
        await reader.cancel();
        return null;
      }
      parts.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = Buffer.concat(parts, length);
  if (allowPdf && bytes.toString("ascii", 0, 5) === "%PDF-") {
    return { bytes, type: "application/pdf", extension: "pdf" };
  }
  if (bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") {
    return { bytes, type: "image/png", extension: "png" };
  }
  if (bytes.subarray(0, 3).toString("hex") === "ffd8ff") {
    return { bytes, type: "image/jpeg", extension: "jpg" };
  }
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
    return { bytes, type: "image/webp", extension: "webp" };
  }
  return null;
}

type Photo = NonNullable<Awaited<ReturnType<typeof readPhotoInput>>>;

function databasePhoto(key: string | null) {
  return key?.startsWith("db/") ?? false;
}

export async function getVehiclePhoto(id: string, key: string) {
  if (databasePhoto(key)) {
    const [photo] = await getDatabase().select().from(vehiclePhotos)
      .where(and(eq(vehiclePhotos.vehicleId, id), eq(vehiclePhotos.key, key)));
    return photo ? { body: Uint8Array.from(photo.bytes), contentType: photo.contentType } : null;
  }
  if (!photoStorageEnabled()) return "storageUnavailable" as const;
  const photo = await get(key, { access: "private" });
  return photo?.statusCode === 200 ? { body: photo.stream, contentType: photo.blob.contentType } : null;
}

async function cleanPhoto(key: string) {
  try {
    await del(key);
  } catch {
    console.error("Could not clean up an unused vehicle photo.");
  }
}

export async function replaceVehiclePhoto(userId: string, id: string, previous: string | null, photo: Photo) {
  const useBlob = photoStorageEnabled();
  const filename = `${randomUUID()}.${photo.extension}`;
  const key = useBlob ? `vehicles/${userId}/${id}/${filename}` : `db/${filename}`;
  if (useBlob) await put(key, photo.bytes, { access: "private", contentType: photo.type });

  let saved: boolean;
  try {
    saved = await getDatabase().transaction(async (transaction) => {
      const [updated] = await transaction.update(vehicles).set({ photoKey: key })
        .where(and(activeVehicles(userId), eq(vehicles.id, id),
          previous ? eq(vehicles.photoKey, previous) : isNull(vehicles.photoKey)))
        .returning({ id: vehicles.id });
      if (!updated) return false;

      if (!useBlob) {
        const values = { key, contentType: photo.type, bytes: photo.bytes };
        await transaction.insert(vehiclePhotos).values({ vehicleId: id, ...values })
          .onConflictDoUpdate({ target: vehiclePhotos.vehicleId, set: values });
      } else if (databasePhoto(previous)) {
        await transaction.delete(vehiclePhotos).where(eq(vehiclePhotos.vehicleId, id));
      }
      return true;
    });
  } catch (error) {
    if (useBlob) await cleanPhoto(key);
    throw error;
  }
  if (useBlob && !saved) await cleanPhoto(key);
  if (useBlob && saved && previous && !databasePhoto(previous)) await cleanPhoto(previous);
  return saved;
}
