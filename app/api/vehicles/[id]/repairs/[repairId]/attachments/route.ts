import { z } from "zod";
import { repairAttachmentKinds } from "@/features/repairs/attachment-kinds";
import { saveRepairAttachment, readRepairAttachment } from "@/features/repairs/server/attachments";
import { photoStorageEnabled, readPhotoInput } from "@/features/vehicles/server/photo";
import { vehicleRequestAccess } from "@/features/vehicles/server/request-access";
import { vehicleIdSchema } from "@/features/vehicles/validation";

export async function POST(request: Request, { params }: RouteContext<"/api/vehicles/[id]/repairs/[repairId]/attachments">) {
  const { id, repairId } = await params;
  const access = await vehicleRequestAccess(request, id);
  if (access instanceof Response) return access;
  if (access.user.demoExpiresAt) return new Response(null, { status: 403 });
  if (!vehicleIdSchema.safeParse(repairId).success) return new Response(null, { status: 404 });
  if (!photoStorageEnabled()) return new Response(null, { status: 503 });

  const kind = z.enum(repairAttachmentKinds).safeParse(new URL(request.url).searchParams.get("kind"));
  if (!kind.success) return new Response(null, { status: 400 });
  const file = await readPhotoInput(request, kind.data === "invoice");
  if (!file) return new Response(null, { status: 400 });

  const saved = await saveRepairAttachment(access.user.id, id, repairId, { ...file, kind: kind.data });
  return new Response(null, { status: saved ? 201 : 404 });
}

export async function GET(request: Request, { params }: RouteContext<"/api/vehicles/[id]/repairs/[repairId]/attachments">) {
  const { id, repairId } = await params;
  const access = await vehicleRequestAccess(request, id);
  if (access instanceof Response) return access;
  const attachmentId = vehicleIdSchema.safeParse(new URL(request.url).searchParams.get("file"));
  if (!attachmentId.success || !vehicleIdSchema.safeParse(repairId).success) return new Response(null, { status: 404 });
  if (!photoStorageEnabled()) return new Response(null, { status: 503 });

  const file = await readRepairAttachment(access.user.id, id, repairId, attachmentId.data);
  if (!file) return new Response(null, { status: 404 });

  return new Response(file.stream, { headers: {
    "content-type": file.type,
    "content-disposition": `attachment; filename="${file.name}"`,
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
  } });
}
