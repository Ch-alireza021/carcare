import { z } from "zod";
import { getCurrentUser } from "@/features/auth/server/session";
import { coordinateSchema } from "@/features/mechanics/map/route-data";
import { reverseAddress } from "@/features/mechanics/server/reverse-address";
import { isSameOrigin, jsonBody } from "@/server/http";

const input = z.object({ point: coordinateSchema, locale: z.enum(["fa", "en"]) });

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  if (!(await getCurrentUser())) return new Response(null, { status: 401 });
  const parsed = input.safeParse(await jsonBody(request));
  if (!parsed.success) return new Response(null, { status: 400 });
  try {
    const result = await reverseAddress(parsed.data.point, parsed.data.locale);
    if ("limited" in result) return new Response(null, { status: 429, headers: { "Retry-After": "1" } });
    return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
