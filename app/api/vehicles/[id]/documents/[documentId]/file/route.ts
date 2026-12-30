import { canAccessDocument, readDocumentFile, storeDocumentFile } from "@/features/documents/server/file";
import { photoStorageEnabled, readPhotoInput } from "@/features/vehicles/server/photo";
import { vehicleRequestAccess } from "@/features/vehicles/server/request-access";
import { vehicleIdSchema } from "@/features/vehicles/validation";

async function accessDocument(request: Request, { params }: RouteContext<"/api/vehicles/[id]/documents/[documentId]/file">) {
  const { id, documentId } = await params;
  const access = await vehicleRequestAccess(request, id);
  if (access instanceof Response) return access;
  if (request.method === "PUT" && access.user.demoExpiresAt) return new Response(null, { status: 403 });
  if (!vehicleIdSchema.safeParse(documentId).success || !(await canAccessDocument(access.user.id, id, documentId))) {
    return new Response(null, { status: 404 });
  }
  if (!photoStorageEnabled()) return new Response(null, { status: 503 });
  return { userId: access.user.id, id, documentId };
}

export async function GET(request: Request, context: RouteContext<"/api/vehicles/[id]/documents/[documentId]/file">) {
  const access = await accessDocument(request, context);
  if (access instanceof Response) return access;

  const file = await readDocumentFile(access.userId, access.id, access.documentId);
  if (!file) return new Response(null, { status: 404 });
  return new Response(file.stream, { headers: {
    "content-type": file.mime,
    "content-disposition": `inline; filename="${file.name}"`,
    "cache-control": "private, no-store",
    "content-security-policy": "default-src 'none'; sandbox",
    "x-content-type-options": "nosniff",
  } });
}

export async function PUT(request: Request, context: RouteContext<"/api/vehicles/[id]/documents/[documentId]/file">) {
  const access = await accessDocument(request, context);
  if (access instanceof Response) return access;

  const file = await readPhotoInput(request, true);
  if (!file) return new Response(null, { status: 400 });
  const saved = await storeDocumentFile(access.userId, access.id, access.documentId, file);
  return new Response(null, { status: saved ? 204 : 404 });
}
