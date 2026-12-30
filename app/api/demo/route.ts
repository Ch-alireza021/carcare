import { authNetwork, authRateLimited, consumeAuthLimit } from "@/features/auth/server/rate-limit";
import { getCurrentUser } from "@/features/auth/server/session";
import { startDemo } from "@/features/demo/server/account";
import { isSameOrigin } from "@/server/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (process.env.DEMO_ENABLED !== "true") return new Response(null, { status: 404 });
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  if (await getCurrentUser()) return new Response(null, { status: 204 });
  if (!(await consumeAuthLimit("demo-network", authNetwork(request), 18))) return authRateLimited();

  await startDemo(request.headers.get("x-carcare-locale") === "en" ? "en" : "fa");
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
