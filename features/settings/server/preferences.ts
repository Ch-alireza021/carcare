import "server-only";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/server/db";
import { userSettings } from "@/server/db/schema";
import { preferencesSchema, type Preferences, type PreferencesUpdate } from "../preferences";

export async function readPreferences(userId: string, locale: "fa" | "en"): Promise<Preferences> {
  const [values] = await getDatabase().select({
    locale: userSettings.locale,
    calendar: userSettings.calendar,
    currencyDisplay: userSettings.currencyDisplay,
    notifyService: userSettings.notifyService,
    notifyDocuments: userSettings.notifyDocuments,
    notifyParts: userSettings.notifyParts,
  }).from(userSettings).where(eq(userSettings.userId, userId));
  const parsed = preferencesSchema.safeParse(values);
  return parsed.success ? parsed.data : {
    locale,
    calendar: locale === "fa" ? "jalali" : "gregorian",
    currencyDisplay: "toman",
    notifyService: true,
    notifyDocuments: true,
    notifyParts: true,
  };
}

export async function savePreferences(userId: string, values: PreferencesUpdate) {
  await getDatabase().insert(userSettings).values({ userId, ...values })
    .onConflictDoUpdate({ target: userSettings.userId, set: { ...values, updatedAt: new Date() } });
}
