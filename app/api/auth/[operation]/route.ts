import { credentialsSchema, registrationSchema } from "@/features/auth/validation";
import { registerAccount, signIn } from "@/features/auth/server/account";
import { clearSession } from "@/features/auth/server/session";
import { authNetwork, authRateLimited, consumeAuthLimit } from "@/features/auth/server/rate-limit";
import { isSameOrigin, jsonBody } from "@/server/http";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: RouteContext<"/api/auth/[operation]">) {
  if (!isSameOrigin(request)) return Response.json({ error: "forbidden" }, { status: 403 });

  const { operation } = await params;
  if (operation === "logout") {
    await clearSession();
    return Response.json({ ok: true });
  }
  if (operation === "register") {
    const input = registrationSchema.safeParse(await jsonBody(request));
    if (!input.success) return Response.json({ error: "invalid" }, { status: 400 });
    if (!(await consumeAuthLimit("register-network", authNetwork(request), 90))) return authRateLimited();
    const locale = request.headers.get("x-carcare-locale") === "en" ? "en" : "fa";
    if (!(await registerAccount(input.data, locale))) {
      return Response.json({ error: "unavailableEmail" }, { status: 409 });
    }
  } else if (operation === "login") {
    const input = credentialsSchema.safeParse(await jsonBody(request));
    if (!input.success) return Response.json({ error: "invalid" }, { status: 400 });
    if (!(await consumeAuthLimit("login-network", authNetwork(request), 120)) ||
        !(await consumeAuthLimit("login-account", input.data.email, 8))) return authRateLimited();
    if (!(await signIn(input.data))) {
      return Response.json({ error: "credentials" }, { status: 401 });
    }
  } else {
    return Response.json({ error: "notFound" }, { status: 404 });
  }

  return Response.json({ ok: true });
}
