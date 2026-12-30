import "server-only";
import { randomUUID } from "node:crypto";
import { eq, lt, sql } from "drizzle-orm";
import { prepareSession, setSessionCookie } from "@/features/auth/server/session";
import { addDays } from "@/features/maintenance/due";
import { getDatabase } from "@/server/db";
import {
  expenses, maintenanceRecords, maintenanceSchedules, maintenanceTypes, mechanicLocations, mechanics,
  repairOrders, sessions, spareParts, users, userSettings, vehicleDocuments, vehicleOdometerLogs, vehicleParts, vehicles,
} from "@/server/db/schema";

export async function startDemo(locale: "en" | "fa") {
  const fa = locale === "fa";
  const today = new Date().toISOString().slice(0, 10);
  const servicedOn = addDays(today, -24);
  const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const session = await getDatabase().transaction(async (transaction) => {
    const [{ id: userId }] = await transaction.insert(users).values({
      name: fa ? "رانندهٔ دمو" : "Demo driver",
      email: `${randomUUID()}@demo.carcare.invalid`,
      passwordHash: "!",
      demoExpiresAt: expiresAt,
    }).returning({ id: users.id });
    await transaction.insert(userSettings).values({ userId, locale, calendar: fa ? "jalali" : "gregorian" });
    const [{ id: vehicleId }] = await transaction.insert(vehicles).values({
      userId, name: fa ? "پژو ۲۰۶" : "Peugeot 206",
      make: fa ? "پژو" : "Peugeot", model: "206", modelYear: 2018, currentMileage: 68_420,
    }).returning({ id: vehicles.id });
    const owner = { userId, vehicleId };
    const [{ id: mechanicId }] = await transaction.insert(mechanics).values({
      userId, name: fa ? "تعمیرگاه نمونهٔ بهار" : "Bahar Demo Garage", favorite: true,
    }).returning({ id: mechanics.id });
    await transaction.insert(mechanicLocations).values({
      userId, mechanicId, address: fa ? "تهران، محدودهٔ ونک" : "Vanak area, Tehran", latitude: 35.7574, longitude: 51.4086,
    });
    const [{ id: repairOrderId }] = await transaction.insert(repairOrders).values({
      ...owner, mechanicId, title: fa ? "تعویض لنت جلو" : "Front brake pad replacement",
      status: "completed", openedOn: servicedOn, completedOn: servicedOn,
    }).returning({ id: repairOrders.id });
    const [{ id: sparePartId }] = await transaction.insert(spareParts).values({
      userId, name: fa ? "لنت ترمز جلو" : "Front brake pads",
    }).returning({ id: spareParts.id });
    await transaction.insert(vehicleParts).values({
      ...owner, sparePartId, repairOrderId, installedOn: servicedOn, replacementMileage: 95_000,
    });
    const [{ id: typeId }] = await transaction.select({ id: maintenanceTypes.id }).from(maintenanceTypes)
      .where(eq(maintenanceTypes.code, "engine_oil"));
    await transaction.insert(maintenanceRecords).values({
      ...owner, typeId, performedOn: servicedOn, mileage: 67_900,
    });
    await transaction.insert(maintenanceSchedules).values({
      ...owner, typeId, intervalDays: 45, intervalKm: 5000,
      dueOn: addDays(servicedOn, 45), dueMileage: 72_900,
    });
    await transaction.insert(expenses).values([
      { ...owner, repairOrderId, category: "repairs", amountRials: BigInt(12_800_000), occurredOn: servicedOn },
      { ...owner, category: "maintenance", amountRials: BigInt(8_500_000), occurredOn: servicedOn },
      { ...owner, category: "fuel", amountRials: BigInt(1_350_000), occurredOn: addDays(today, -4) },
    ]);
    await transaction.insert(vehicleOdometerLogs).values([
      { ...owner, mileage: 67_900, recordedAt: new Date(servicedOn) },
      { ...owner, mileage: 68_420, recordedAt: new Date(today) },
    ]);
    await transaction.insert(vehicleDocuments).values({
      ...owner, title: fa ? "بیمهٔ شخص ثالث نمونه" : "Sample third-party insurance",
      kind: "insurance", expiresOn: addDays(today, 12),
    });
    const demoSession = prepareSession(userId, expiresAt);
    await transaction.insert(sessions).values(demoSession.data);
    return demoSession;
  });
  await setSessionCookie(session);
}

export async function pruneDemoAccounts() {
  await getDatabase().delete(users).where(lt(users.demoExpiresAt, sql`now()`));
}
