import { saveRepair } from "@/features/repairs/server/repairs";
import { repairSchema } from "@/features/repairs/validation";
import { vehicleRequestAccess } from "@/features/vehicles/server/request-access";
import { jsonBody } from "@/server/http";

export async function POST(request: Request, { params }: RouteContext<"/api/vehicles/[id]/repairs">) {
  const { id } = await params;
  const access = await vehicleRequestAccess(request, id);
  if (access instanceof Response) return access;

  const input = repairSchema.safeParse(await jsonBody(request));
  if (!input.success) return Response.json({ error: "invalid" }, { status: 400 });

  const repair = await saveRepair(access.user.id, id, input.data);
  return repair ? Response.json(repair, { status: 201 }) : Response.json({ error: "notFound" }, { status: 404 });
}
