import "server-only";
import { and, eq, lt, sql } from "drizzle-orm";
import { getDatabase } from "@/server/db";
import { auditLogs, authRateLimits, sessions } from "@/server/db/schema";

export async function pruneAuthRecords() {
  const db = getDatabase();
  await Promise.all([
    db.delete(authRateLimits).where(lt(authRateLimits.expiresAt, sql`now()`)),
    db.delete(sessions).where(lt(sessions.expiresAt, sql`now()`)),
    db.delete(auditLogs).where(and(
      eq(auditLogs.resourceType, "account"),
      lt(auditLogs.createdAt, sql`now() - interval '30 days'`),
    )),
  ]);
}
