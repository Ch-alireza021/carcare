import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import type { z } from "zod";
import type { credentialsSchema, registrationSchema } from "../validation";
import { getDatabase } from "@/server/db";
import { auditLogs, sessions, users, userSettings } from "@/server/db/schema";
import { hashPassword, verifyPassword } from "./password";
import { prepareSession, setSessionCookie } from "./session";

export async function registerAccount(input: z.infer<typeof registrationSchema>, locale: "fa" | "en") {
  const passwordHash = await hashPassword(input.password);
  const session = await getDatabase().transaction(async (transaction) => {
    const [user] = await transaction.insert(users)
      .values({ name: input.name, email: input.email, passwordHash })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });
    if (!user) return null;

    await transaction.insert(userSettings).values({
      userId: user.id,
      locale,
      calendar: locale === "fa" ? "jalali" : "gregorian",
    });
    const newSession = prepareSession(user.id);
    await transaction.insert(sessions).values(newSession.data);
    await transaction.insert(auditLogs).values({ userId: user.id, action: "register", resourceType: "account" });
    return newSession;
  });
  if (!session) return false;

  await setSessionCookie(session);
  return true;
}

export async function signIn(input: z.infer<typeof credentialsSchema>) {
  const db = getDatabase();
  const [user] = await db.select({ id: users.id, passwordHash: users.passwordHash })
    .from(users).where(and(eq(users.email, input.email), isNull(users.demoExpiresAt))).limit(1);
  const valid = await verifyPassword(input.password, user?.passwordHash);
  if (!valid || !user) return false;

  const session = prepareSession(user.id);
  await db.transaction(async (transaction) => {
    await transaction.insert(sessions).values(session.data);
    await transaction.insert(auditLogs).values({ userId: user.id, action: "login", resourceType: "account" });
  });
  await setSessionCookie(session);
  return true;
}
