import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDatabase } from "@/server/db";
import { auditLogs, sessions, users } from "@/server/db/schema";

const cookieName = "carcare_session";
const lifetime = 60 * 60 * 24 * 7;

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function prepareSession(userId: string, expiresAt = new Date(Date.now() + lifetime * 1000)) {
  const token = randomBytes(32).toString("base64url");
  return { token, data: { userId, tokenHash: tokenHash(token), expiresAt } };
}

export async function setSessionCookie(session: ReturnType<typeof prepareSession>) {
  (await cookies()).set(cookieName, session.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: session.data.expiresAt,
  });
}

export async function getCurrentUser() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) return null;

  const [user] = await getDatabase()
    .select({ id: users.id, name: users.name, email: users.email, demoExpiresAt: users.demoExpiresAt })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, tokenHash(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);

  return user ?? null;
}

export async function clearSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  if (token && /^[\w-]{43}$/.test(token)) {
    await getDatabase().transaction(async (transaction) => {
      const [removed] = await transaction.delete(sessions).where(eq(sessions.tokenHash, tokenHash(token)))
        .returning({ userId: sessions.userId });
      if (removed) {
        await transaction.insert(auditLogs).values({ userId: removed.userId, action: "logout", resourceType: "account" });
      }
    });
  }
  cookieStore.delete(cookieName);
}
