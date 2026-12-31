import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { expenseInputAmount, type CurrencyDisplay } from "@/features/expenses/money";
import { activeMechanics } from "@/features/mechanics/server/mechanics";
import { readPreferences } from "@/features/settings/server/preferences";
import { activeVehicles } from "@/features/vehicles/server/vehicles";
import { getDatabase } from "@/server/db";
import {
  expenses, maintenanceRecords, maintenanceTypes, mechanics, repairDetails, repairOrders, spareParts,
  vehicleOdometerLogs, vehicleParts, vehicles,
} from "@/server/db/schema";
import type { ReportKind } from "../report-options";

export type ReportCell = string | number;
export const reportLimit = 500;
const limit = reportLimit + 1;

function reportAmount(rials: bigint, currency: CurrencyDisplay) {
  const value = expenseInputAmount(rials.toString(), currency);
  return rials <= BigInt(999_999_999_999_999) ? Number(value) : value;
}

export async function makeReport(userId: string, kind: ReportKind, locale: "fa" | "en") {
  const [t, preferences] = await Promise.all([
    getTranslations({ locale, namespace: "reports" }), readPreferences(userId, locale),
  ]);
  const db = getDatabase();
  const owned = activeVehicles(userId);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", calendar: preferences.calendar === "jalali" ? "persian" : "gregory", timeZone: "UTC",
  });

  function day(value: string | null) {
    return value ? date.format(new Date(`${value}T00:00:00Z`)) : "";
  }

  function sheet(columns: string[], rows: ReportCell[][], days: (string | null)[]) {
    return {
      title: t(kind), columns, rows: rows.slice(0, reportLimit), days: days.slice(0, reportLimit), locale,
      truncated: rows.length > reportLimit,
      limitMessage: t("limit", { count: reportLimit }),
      emptyMessage: t("empty"),
    };
  }

  switch (kind) {
    case "maintenance": {
      const records = await db.select({
        vehicle: vehicles.name, performed: maintenanceRecords.performedOn,
        type: sql<string>`coalesce(${maintenanceRecords.customName}, ${locale === "fa" ? maintenanceTypes.nameFa : maintenanceTypes.nameEn})`,
        mileage: maintenanceRecords.mileage, notes: maintenanceRecords.notes,
      }).from(maintenanceRecords).innerJoin(vehicles, eq(vehicles.id, maintenanceRecords.vehicleId))
        .leftJoin(maintenanceTypes, eq(maintenanceTypes.id, maintenanceRecords.typeId))
        .where(and(owned, eq(maintenanceRecords.userId, userId), isNull(maintenanceRecords.deletedAt)))
        .orderBy(desc(maintenanceRecords.performedOn), desc(maintenanceRecords.id)).limit(limit);
      return sheet([t("vehicle"), t("entry"), t("date"), t("mileage"), t("notes")],
        records.map((r) => [r.vehicle, r.type, day(r.performed), r.mileage ?? "", r.notes ?? ""]), records.map((r) => r.performed));
    }
    case "repairs": {
      const status = await getTranslations({ locale, namespace: "repairs" });
      const ui = await getTranslations({ locale, namespace: "ui" });
      const records = await db.select({
        vehicle: vehicles.name, title: repairOrders.title, status: repairOrders.status, day: repairOrders.openedOn,
        cost: sql<string | null>`(select sum(d.amount_rials)::text from ${repairDetails} d
          where d.repair_order_id = ${repairOrders.id} and d.user_id = ${repairOrders.userId})`,
      }).from(repairOrders).innerJoin(vehicles, eq(vehicles.id, repairOrders.vehicleId))
        .where(and(owned, eq(repairOrders.userId, userId), isNull(repairOrders.deletedAt)))
        .orderBy(desc(repairOrders.openedOn), desc(repairOrders.id)).limit(limit);
      const currency = preferences.currencyDisplay;
      return sheet([t("vehicle"), t("entry"), t("date"), t("status"), t("amount", { currency: ui(currency) })],
        records.map((r) => [r.vehicle, r.title, day(r.day), status(r.status),
          r.cost === null ? "" : reportAmount(BigInt(r.cost), currency)]), records.map((r) => r.day));
    }
    case "expenses": {
      const labels = await getTranslations({ locale, namespace: "expenses" });
      const ui = await getTranslations({ locale, namespace: "ui" });
      const records = await db.select({
        vehicle: vehicles.name, day: expenses.occurredOn, category: expenses.category, cost: expenses.amountRials, notes: expenses.notes,
      }).from(expenses).leftJoin(vehicles, and(eq(vehicles.id, expenses.vehicleId), eq(vehicles.userId, userId)))
        .where(and(eq(expenses.userId, userId), isNull(expenses.deletedAt)))
        .orderBy(desc(expenses.occurredOn), desc(expenses.id)).limit(limit);
      const currency = preferences.currencyDisplay;
      return sheet([t("vehicle"), t("entry"), t("date"), t("amount", { currency: ui(currency) }), t("notes")],
        records.map((r) => [r.vehicle ?? "", labels(r.category), day(r.day), reportAmount(r.cost, currency), r.notes ?? ""]), records.map((r) => r.day));
    }
    case "mechanics": {
      const records = await db.select({
        name: mechanics.name, phone: mechanics.phone, whatsapp: mechanics.whatsapp, favorite: mechanics.favorite, notes: mechanics.notes, createdAt: mechanics.createdAt,
      }).from(mechanics).where(activeMechanics(userId)).orderBy(desc(mechanics.createdAt), desc(mechanics.id)).limit(limit);
      return sheet([t("entry"), t("phone"), t("whatsapp"), t("favorite"), t("notes")],
        records.map((r) => [r.name, r.phone ?? "", r.whatsapp ?? "", r.favorite ? t("yes") : t("no"), r.notes ?? ""]), records.map((r) => r.createdAt.toISOString().slice(0, 10)));
    }
    case "parts": {
      const records = await db.select({
        vehicle: vehicles.name, name: spareParts.name, brand: spareParts.brand, installed: vehicleParts.installedOn,
        replacement: vehicleParts.replacementOn, mileage: vehicleParts.replacementMileage,
      }).from(vehicleParts).innerJoin(vehicles, eq(vehicles.id, vehicleParts.vehicleId))
        .innerJoin(spareParts, and(eq(spareParts.id, vehicleParts.sparePartId), eq(spareParts.userId, userId), isNull(spareParts.deletedAt)))
        .where(and(owned, eq(vehicleParts.userId, userId), isNull(vehicleParts.deletedAt)))
        .orderBy(desc(vehicleParts.createdAt), desc(vehicleParts.id)).limit(limit);
      return sheet([t("vehicle"), t("entry"), t("brand"), t("installed"), t("replacement"), t("mileage")],
        records.map((r) => [r.vehicle, r.name, r.brand ?? "", day(r.installed), day(r.replacement), r.mileage ?? ""]), records.map((r) => r.installed ?? r.replacement));
    }
    case "odometer": {
      const records = await db.select({ vehicle: vehicles.name, recorded: vehicleOdometerLogs.recordedAt, mileage: vehicleOdometerLogs.mileage })
        .from(vehicleOdometerLogs).innerJoin(vehicles, eq(vehicles.id, vehicleOdometerLogs.vehicleId))
        .where(and(owned, eq(vehicleOdometerLogs.userId, userId)))
        .orderBy(desc(vehicleOdometerLogs.recordedAt), desc(vehicleOdometerLogs.id)).limit(limit);
      return sheet([t("vehicle"), t("date"), t("mileage")], records.map((r) => [r.vehicle, date.format(r.recorded), r.mileage]), records.map((r) => r.recorded.toISOString().slice(0, 10)));
    }
  }
}

export type ReportSheet = Awaited<ReturnType<typeof makeReport>>;
