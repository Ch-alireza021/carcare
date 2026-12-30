import { getCurrentUser } from "@/features/auth/server/session";
import { markNotificationRead } from "@/features/notifications/server/inbox";
import { vehicleIdSchema } from "@/features/vehicles/validation";
import { isSameOrigin } from "@/server/http";

export async function PATCH(request: Request, { params }: RouteContext<"/api/notifications/[id]">) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const { id } = await params;
  if (!vehicleIdSchema.safeParse(id).success) return new Response(null, { status: 404 });

  return new Response(null, { status: await markNotificationRead(user.id, id) ? 204 : 404 });
}
