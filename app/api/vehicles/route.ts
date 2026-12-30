import { getCurrentUser } from "@/features/auth/server/session";
import { createVehicle, listVehicles } from "@/features/vehicles/server/vehicles";
import { newVehicleSchema } from "@/features/vehicles/validation";
import { isSameOrigin, jsonBody } from "@/server/http";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthenticated" }, { status: 401 });
  return Response.json(await listVehicles(user.id));
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthenticated" }, { status: 401 });
  const input = newVehicleSchema.safeParse(await jsonBody(request));
  if (!input.success) return Response.json({ error: "invalid" }, { status: 400 });
  return Response.json(await createVehicle(user.id, input.data), { status: 201 });
}
