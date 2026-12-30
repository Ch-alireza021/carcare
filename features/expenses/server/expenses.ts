import "server-only";
import { and, count, desc, eq, gte, isNull, lte, min, sql, sum } from "drizzle-orm";
import { activeVehicles } from "@/features/vehicles/server/vehicles";
import { getDatabase } from "@/server/db";
import { expenses, vehicleOdometerLogs, vehicles } from "@/server/db/schema";
import type { ExpenseValues } from "../validation";

function ownedExpenses(userId: string) {
  return and(eq(expenses.userId, userId), isNull(expenses.deletedAt));
}

export async function readExpenses(userId: string, { vehicleId, category, period }: {
  vehicleId?: string; category?: ExpenseValues["category"]; period: "month" | "year";
}) {
  const db = getDatabase();
  const scope = and(ownedExpenses(userId), vehicleId ? eq(expenses.vehicleId, vehicleId) : undefined,
    category ? eq(expenses.category, category) : undefined);
  const periodKey = period === "year"
    ? sql<string>`to_char(${expenses.occurredOn}, 'YYYY')`
    : sql<string>`to_char(${expenses.occurredOn}, 'YYYY-MM')`;
  const now = new Date();
  const start = period === "year"
    ? new Date(Date.UTC(now.getUTCFullYear() - 4, 0, 1))
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));

  const [records, [stats], history, readings] = await Promise.all([
    db.select().from(expenses).where(scope).orderBy(desc(expenses.occurredOn), desc(expenses.createdAt)).limit(100),
    db.select({ count: count(), amount: sum(expenses.amountRials) }).from(expenses).where(scope),
    db.select({ period: periodKey, amount: sum(expenses.amountRials) }).from(expenses)
      .where(and(scope, gte(expenses.occurredOn, start.toISOString().slice(0, 10)), lte(expenses.occurredOn, now.toISOString().slice(0, 10))))
      .groupBy(periodKey).orderBy(periodKey),
    vehicleId ? db.select({ initial: min(vehicleOdometerLogs.mileage), current: vehicles.currentMileage })
      .from(vehicles).leftJoin(vehicleOdometerLogs, and(eq(vehicleOdometerLogs.vehicleId, vehicles.id), eq(vehicleOdometerLogs.userId, userId)))
      .where(and(activeVehicles(userId), eq(vehicles.id, vehicleId)))
      .groupBy(vehicles.id, vehicles.currentMileage) : [],
  ]);
  const amount = BigInt(stats.amount ?? 0);
  const measured = readings[0];
  const distance = measured?.initial != null ? measured.current - measured.initial : 0;
  return { records, count: stats.count, amount, history, distance, perKm: distance > 0 ? amount / BigInt(distance) : null };
}

export function saveExpense(userId: string, input: ExpenseValues, id?: string): Promise<{ id: string } | "invalid" | "notFound"> {
  const { amountRials, ...details } = input;
  const values = { ...details, amountRials: BigInt(amountRials) };

  return getDatabase().transaction(async (transaction) => {
    if (input.vehicleId) {
      const [vehicle] = await transaction.select({ id: vehicles.id }).from(vehicles)
        .where(and(activeVehicles(userId), eq(vehicles.id, input.vehicleId))).for("update");
      if (!vehicle) return "invalid";
    }
    const [saved] = id
      ? await transaction.update(expenses).set({
        ...values,
        repairOrderId: sql`case when ${expenses.vehicleId} is not distinct from ${values.vehicleId}::uuid then ${expenses.repairOrderId} else null end`,
      }).where(and(ownedExpenses(userId), eq(expenses.id, id))).returning({ id: expenses.id })
      : await transaction.insert(expenses).values({ ...values, userId }).returning({ id: expenses.id });

    return saved ?? "notFound";
  });
}

export async function removeExpense(userId: string, id: string) {
  const [removed] = await getDatabase().update(expenses).set({ deletedAt: new Date() })
    .where(and(ownedExpenses(userId), eq(expenses.id, id))).returning({ id: expenses.id });
  return Boolean(removed);
}
