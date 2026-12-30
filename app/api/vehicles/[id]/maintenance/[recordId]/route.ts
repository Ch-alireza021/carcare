import { changeMaintenance } from "@/features/maintenance/server/maintenance";
import { maintenanceSchema } from "@/features/maintenance/validation";
import { vehicleRequestAccess } from "@/features/vehicles/server/request-access";
import { vehicleIdSchema } from "@/features/vehicles/validation";
import { jsonBody } from "@/server/http";

async function mutate(request: Request, { params }: RouteContext<"/api/vehicles/[id]/maintenance/[recordId]">) {
  const { id, recordId } = await params;
  const access = await vehicleRequestAccess(request, id);
  if (access instanceof Response) return access;
  if (!vehicleIdSchema.safeParse(recordId).success) return new Response(null, { status: 404 });

  if (request.method === "DELETE") {
    const result = await changeMaintenance(access.user.id, id, { kind: "delete", recordId });
    return new Response(null, { status: result === "recorded" ? 204 : 404 });
  }

  const input = maintenanceSchema.safeParse(await jsonBody(request));
  if (!input.success) return Response.json({ error: "invalid" }, { status: 400 });
  const result = await changeMaintenance(access.user.id, id, { kind: "save", recordId, input: input.data });
  if (result === "recorded") return Response.json({ ok: true });
  return Response.json({ error: result }, { status: result === "notFound" ? 404 : 400 });
}

export { mutate as PATCH, mutate as DELETE };
