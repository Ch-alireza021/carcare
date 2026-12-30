import { getCurrentUser } from "@/features/auth/server/session";
import { removeMechanic, saveMechanic } from "@/features/mechanics/server/mechanics";
import { mechanicIdSchema, mechanicSchema } from "@/features/mechanics/validation";
import { isSameOrigin, jsonBody } from "@/server/http";

async function mutate(request: Request, { params }: RouteContext<"/api/mechanics/[[...id]]">) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const { id = [] } = await params;
  if (request.method === "POST" ? id.length !== 0 : id.length !== 1 || !mechanicIdSchema.safeParse(id[0]).success) {
    return new Response(null, { status: 404 });
  }

  if (request.method === "DELETE") {
    return new Response(null, { status: await removeMechanic(user.id, id[0]) ? 204 : 404 });
  }
  const input = mechanicSchema.safeParse(await jsonBody(request));
  if (!input.success) return new Response(null, { status: 400 });

  const result = await saveMechanic(user.id, input.data, id[0]);
  if (result === "invalid") return new Response(null, { status: 400 });
  if (result === "notFound") return new Response(null, { status: 404 });
  return Response.json(result, { status: id.length ? 200 : 201 });
}

export { mutate as POST, mutate as PATCH, mutate as DELETE };
