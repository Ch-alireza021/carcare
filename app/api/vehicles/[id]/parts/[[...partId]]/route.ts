import { removeVehiclePart, saveVehiclePart } from "@/features/parts/server/parts";
import { partSchema } from "@/features/parts/validation";
import { vehicleRequestAccess } from "@/features/vehicles/server/request-access";
import { vehicleIdSchema } from "@/features/vehicles/validation";
import { jsonBody } from "@/server/http";

async function mutate(request: Request, { params }: RouteContext<"/api/vehicles/[id]/parts/[[...partId]]">) {
  const { id, partId = [] } = await params;
  const access = await vehicleRequestAccess(request, id);
  if (access instanceof Response) return access;
  if (request.method === "POST" ? partId.length !== 0 : partId.length !== 1 || !vehicleIdSchema.safeParse(partId[0]).success) {
    return new Response(null, { status: 404 });
  }

  if (request.method === "DELETE") {
    return new Response(null, { status: await removeVehiclePart(access.user.id, id, partId[0]) ? 204 : 404 });
  }
  const input = partSchema.safeParse(await jsonBody(request));
  if (!input.success) return new Response(null, { status: 400 });

  const result = await saveVehiclePart(access.user.id, id, input.data, partId[0]);
  if (result === "invalid") return new Response(null, { status: 400 });
  if (result === "notFound") return new Response(null, { status: 404 });
  return Response.json(result, { status: partId.length ? 200 : 201 });
}

export { mutate as POST, mutate as PATCH, mutate as DELETE };
