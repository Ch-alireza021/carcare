import "server-only";
import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { sql } from "drizzle-orm";
import { getDatabase } from "@/server/db";
import { authRateLimits } from "@/server/db/schema";

const windowSeconds = 15 * 60;

export async function consumeAuthLimit(scope: string, subject: string, limit: number) {
  const key = createHash("sha256").update(scope).update("\0").update(subject).digest("hex");
  const expiresAt = new Date(Date.now() + windowSeconds * 1000);
  const expired = sql`${authRateLimits.expiresAt} <= now()`;
  const accepted = await getDatabase().insert(authRateLimits).values({ key, attempts: 1, expiresAt })
    .onConflictDoUpdate({
      target: authRateLimits.key,
      set: {
        attempts: sql`case when ${expired} then 1 else ${authRateLimits.attempts} + 1 end`,
        expiresAt: sql`case when ${expired} then excluded.expires_at else ${authRateLimits.expiresAt} end`,
      },
      setWhere: sql`${expired} or ${authRateLimits.attempts} < ${limit}`,
    }).returning({ key: authRateLimits.key });
  return accepted.length > 0;
}

export function authNetwork(request: Request) {
  const address = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for") : null;
  return address && isIP(address) ? address : "unattributed";
}

export function authRateLimited() {
  return Response.json({ error: "rateLimited" }, { status: 429, headers: { "Retry-After": String(windowSeconds) } });
}
