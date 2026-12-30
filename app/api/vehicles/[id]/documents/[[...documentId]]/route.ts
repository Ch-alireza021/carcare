import { removeVehicleDocument, saveVehicleDocument } from "@/features/documents/server/documents";
import { documentSchema } from "@/features/documents/validation";
import { vehicleRequestAccess } from "@/features/vehicles/server/request-access";
import { vehicleIdSchema } from "@/features/vehicles/validation";
import { jsonBody } from "@/server/http";

async function mutate(request: Request, { params }: RouteContext<"/api/vehicles/[id]/documents/[[...documentId]]">) {
  const { id, documentId = [] } = await params;
  const access = await vehicleRequestAccess(request, id);
  if (access instanceof Response) return access;
  if (request.method === "POST" ? documentId.length !== 0 : documentId.length !== 1 || !vehicleIdSchema.safeParse(documentId[0]).success) {
    return new Response(null, { status: 404 });
  }

  if (request.method === "DELETE") {
    return new Response(null, { status: await removeVehicleDocument(access.user.id, id, documentId[0]) ? 204 : 404 });
  }

  const input = documentSchema.safeParse(await jsonBody(request));
  if (!input.success) return new Response(null, { status: 400 });
  const result = await saveVehicleDocument(access.user.id, id, input.data, documentId[0]);
  return result ? Response.json(result, { status: documentId.length ? 200 : 201 }) : new Response(null, { status: 404 });
}

export { mutate as POST, mutate as PATCH, mutate as DELETE };
