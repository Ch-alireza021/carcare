import { z } from "zod";
import { getCurrentUser } from "@/features/auth/server/session";
import { coordinateSchema } from "@/features/mechanics/map/route-data";
import { fetchDrivingRoute } from "@/features/mechanics/server/driving-route";
import { readMechanicLocation } from "@/features/mechanics/server/mechanics";
import { mechanicIdSchema } from "@/features/mechanics/validation";
import { isSameOrigin, jsonBody } from "@/server/http";

const input = z.object({ mechanicId: mechanicIdSchema, origin: coordinateSchema });

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const parsed = input.safeParse(await jsonBody(request));
  if (!parsed.success) return new Response(null, { status: 400 });
  const destination = await readMechanicLocation(user.id, parsed.data.mechanicId);
  if (!destination) return new Response(null, { status: 404 });
  try {
    const route = await fetchDrivingRoute(parsed.data.origin, destination);
    return Response.json(route, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
