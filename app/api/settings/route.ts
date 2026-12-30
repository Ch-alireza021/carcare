import { getCurrentUser } from "@/features/auth/server/session";
import { preferencesUpdateSchema } from "@/features/settings/preferences";
import { savePreferences } from "@/features/settings/server/preferences";
import { isSameOrigin, jsonBody } from "@/server/http";

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthenticated" }, { status: 401 });
  const input = preferencesUpdateSchema.safeParse(await jsonBody(request));
  if (!input.success) return Response.json({ error: "invalid" }, { status: 400 });

  await savePreferences(user.id, input.data);
  return Response.json({ ok: true });
}
