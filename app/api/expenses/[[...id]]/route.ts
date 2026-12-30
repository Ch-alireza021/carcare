import { getCurrentUser } from "@/features/auth/server/session";
import { removeExpense, saveExpense } from "@/features/expenses/server/expenses";
import { expenseSchema } from "@/features/expenses/validation";
import { vehicleIdSchema } from "@/features/vehicles/validation";
import { isSameOrigin, jsonBody } from "@/server/http";

async function mutate(request: Request, { params }: RouteContext<"/api/expenses/[[...id]]">) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const { id = [] } = await params;
  if (request.method === "POST" ? id.length !== 0 : id.length !== 1 || !vehicleIdSchema.safeParse(id[0]).success) {
    return new Response(null, { status: 404 });
  }

  if (request.method === "DELETE") {
    return new Response(null, { status: await removeExpense(user.id, id[0]) ? 204 : 404 });
  }
  const input = expenseSchema.safeParse(await jsonBody(request));
  if (!input.success) return new Response(null, { status: 400 });

  const result = await saveExpense(user.id, input.data, id[0]);
  if (result === "invalid") return new Response(null, { status: 400 });
  if (result === "notFound") return new Response(null, { status: 404 });
  return Response.json(result, { status: id.length ? 200 : 201 });
}

export { mutate as POST, mutate as PATCH, mutate as DELETE };
