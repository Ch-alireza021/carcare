import { timingSafeEqual } from "node:crypto";
import { pruneAuthRecords } from "@/features/auth/server/prune";
import { pruneDemoAccounts } from "@/features/demo/server/account";
import { refreshInbox } from "@/features/notifications/server/inbox";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const supplied = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  if (!secret || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return new Response(null, { status: 401 });
  }

  await pruneAuthRecords();
  await pruneDemoAccounts();
  await refreshInbox();
  return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
