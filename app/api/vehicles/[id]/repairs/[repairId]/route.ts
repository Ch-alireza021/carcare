import { deleteRepair, saveRepair } from "@/features/repairs/server/repairs";
import { repairSchema } from "@/features/repairs/validation";
import { vehicleRequestAccess } from "@/features/vehicles/server/request-access";
import { vehicleIdSchema } from "@/features/vehicles/validation";
import { jsonBody } from "@/server/http";

async function mutate(request: Request, { params }: RouteContext<"/api/vehicles/[id]/repairs/[repairId]">) {
  const { id, repairId } = await params;
  const access = await vehicleRequestAccess(request, id);
  if (access instanceof Response) return access;
  if (!vehicleIdSchema.safeParse(repairId).success) return Response.json({ error: "notFound" }, { status: 404 });

  if (request.method === "DELETE") {
    const repair = await deleteRepair(access.user.id, id, repairId);
    return repair ? new Response(null, { status: 204 }) : Response.json({ error: "notFound" }, { status: 404 });
  }

  const input = repairSchema.safeParse(await jsonBody(request));
  if (!input.success) return Response.json({ error: "invalid" }, { status: 400 });

  const repair = await saveRepair(access.user.id, id, input.data, repairId);
  return repair ? Response.json(repair) : Response.json({ error: "notFound" }, { status: 404 });
}

export { mutate as PATCH, mutate as DELETE };
