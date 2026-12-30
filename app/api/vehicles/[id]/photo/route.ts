import { getCurrentUser } from "@/features/auth/server/session";
import {
  getVehiclePhoto, photoStorageEnabled, readPhotoInput, replaceVehiclePhoto,
} from "@/features/vehicles/server/photo";
import { readVehicle } from "@/features/vehicles/server/vehicles";
import { vehicleIdSchema } from "@/features/vehicles/validation";
import { isSameOrigin } from "@/server/http";

async function authorize(id: string) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthenticated" }, { status: 401 });
  const vehicle = vehicleIdSchema.safeParse(id).success ? await readVehicle(user.id, id) : null;
  if (!vehicle) return Response.json({ error: "notFound" }, { status: 404 });
  return { user, vehicle };
}

export async function GET(_request: Request, { params }: RouteContext<"/api/vehicles/[id]/photo">) {
  const { id } = await params;
  const access = await authorize(id);
  if (access instanceof Response) return access;
  if (!access.vehicle.photoKey) return new Response(null, { status: 404 });
  if (!photoStorageEnabled()) return new Response(null, { status: 503 });

  const result = await getVehiclePhoto(access.vehicle.photoKey);
  if (!result || result.statusCode !== 200) return new Response(null, { status: 404 });
  return new Response(result.stream, { headers: {
    "content-type": result.blob.contentType,
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
  } });
}

export async function PUT(request: Request, { params }: RouteContext<"/api/vehicles/[id]/photo">) {
  if (!isSameOrigin(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  const { id } = await params;
  const access = await authorize(id);
  if (access instanceof Response) return access;
  if (access.user.demoExpiresAt) return Response.json({ error: "forbidden" }, { status: 403 });
  if (!photoStorageEnabled()) return Response.json({ error: "storageUnavailable" }, { status: 503 });
  const photo = await readPhotoInput(request);
  if (!photo) return Response.json({ error: "invalidPhoto" }, { status: 400 });

  const saved = await replaceVehiclePhoto(access.user.id, id, access.vehicle.photoKey, photo);
  return saved ? Response.json({ ok: true }) : Response.json({ error: "conflict" }, { status: 409 });
}
