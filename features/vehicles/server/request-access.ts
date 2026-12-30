import "server-only";
import { getCurrentUser } from "@/features/auth/server/session";
import { isSameOrigin } from "@/server/http";
import { vehicleIdSchema } from "../validation";
import { readVehicle } from "./vehicles";

export async function vehicleRequestAccess(request: Request, id: string) {
  if (request.method !== "GET" && !isSameOrigin(request)) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthenticated" }, { status: 401 });
  const vehicle = vehicleIdSchema.safeParse(id).success ? await readVehicle(user.id, id) : null;
  if (!vehicle) return Response.json({ error: "notFound" }, { status: 404 });

  return { user, vehicle };
}
