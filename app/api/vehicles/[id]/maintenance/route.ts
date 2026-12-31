import { createMaintenance } from "@/features/maintenance/server/maintenance";
import { createMaintenanceSchema } from "@/features/maintenance/validation";
import { vehicleRequestAccess } from "@/features/vehicles/server/request-access";
import { jsonBody } from "@/server/http";

export async function POST(request: Request, { params }: RouteContext<"/api/vehicles/[id]/maintenance">) {
  const { id } = await params;
  const access = await vehicleRequestAccess(request, id);
  if (access instanceof Response) return access;
  const input = createMaintenanceSchema.safeParse(await jsonBody(request));
  if (!input.success) return Response.json({ error: "invalid" }, { status: 400 });

  const result = await createMaintenance(access.user.id, id, input.data);
  if (result === "recorded") return Response.json({ ok: true }, { status: 201 });
  return Response.json({ error: result }, { status: result === "notFound" ? 404 : 400 });
}
