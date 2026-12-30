import { getCurrentUser } from "@/features/auth/server/session";
import { recordOdometer } from "@/features/vehicles/server/odometer";
import { odometerSchema, vehicleIdSchema } from "@/features/vehicles/validation";
import { isSameOrigin, jsonBody } from "@/server/http";

export async function POST(request: Request, { params }: RouteContext<"/api/vehicles/[id]/odometer">) {
  if (!isSameOrigin(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthenticated" }, { status: 401 });

  const { id } = await params;
  if (!vehicleIdSchema.safeParse(id).success) return Response.json({ error: "notFound" }, { status: 404 });
  const input = odometerSchema.safeParse(await jsonBody(request));
  if (!input.success) return Response.json({ error: "invalid" }, { status: 400 });

  const result = await recordOdometer(user.id, id, input.data.mileage);
  if (result === "notFound") return Response.json({ error: result }, { status: 404 });
  if (result === "notIncreasing") return Response.json({ error: result }, { status: 409 });

  return Response.json({ ok: true }, { status: 201 });
}
