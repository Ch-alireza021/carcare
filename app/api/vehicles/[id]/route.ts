import { getCurrentUser } from "@/features/auth/server/session";
import { readVehicle, removeVehicle, updateVehicle } from "@/features/vehicles/server/vehicles";
import { vehicleIdSchema, vehicleValuesSchema } from "@/features/vehicles/validation";
import { isSameOrigin, jsonBody } from "@/server/http";

async function handle(request: Request, { params }: RouteContext<"/api/vehicles/[id]">) {
  if (request.method !== "GET" && !isSameOrigin(request)) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthenticated" }, { status: 401 });

  const { id } = await params;
  if (!vehicleIdSchema.safeParse(id).success) return Response.json({ error: "notFound" }, { status: 404 });

  const result = await perform();
  if (!result) return Response.json({ error: "notFound" }, { status: 404 });
  return result instanceof Response ? result : Response.json(result);

  async function perform() {
    if (!user) return null;
    if (request.method === "GET") return readVehicle(user.id, id);
    if (request.method === "DELETE") return removeVehicle(user.id, id);
    const input = vehicleValuesSchema.safeParse(await jsonBody(request));
    if (!input.success) return Response.json({ error: "invalid" }, { status: 400 });
    return updateVehicle(user.id, id, input.data);
  }
}

export { handle as GET, handle as PATCH, handle as DELETE };
