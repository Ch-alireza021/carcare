import { sql } from "drizzle-orm";
import {
  bigint, boolean, check, customType, date, doublePrecision, foreignKey, index, integer,
  pgEnum, pgTable, text, timestamp, unique, uuid,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

function timestamps() {
  return {
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull()
      .$onUpdate(() => new Date()),
  };
}

export const repairStatus = pgEnum("repair_status", [
  "new", "in_progress", "waiting_for_parts", "completed", "cancelled",
]);

export const documentKind = pgEnum("document_kind", [
  "insurance", "registration", "inspection", "purchase", "repair_invoice", "other",
]);

export const expenseCategory = pgEnum("expense_category", [
  "repairs", "maintenance", "spare_parts", "fuel", "insurance",
  "inspection", "washing", "taxes_and_fees", "other",
]);

export const users = pgTable("users", {
  id: uuid().defaultRandom().primaryKey(),
  email: text().notNull().unique(),
  name: text().notNull(),
  passwordHash: text().notNull(),
  demoExpiresAt: timestamp({ withTimezone: true }),
  ...timestamps(),
}, (table) => [index().on(table.demoExpiresAt).where(sql`${table.demoExpiresAt} is not null`)]);

export const authRateLimits = pgTable("auth_rate_limits", {
  key: text().primaryKey(),
  attempts: integer().notNull(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
}, (table) => [index().on(table.expiresAt)]);

export const userSettings = pgTable("user_settings", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  locale: text().notNull().default("fa"),
  calendar: text().notNull().default("jalali"),
  currencyDisplay: text().notNull().default("toman"),
  notifyService: boolean().notNull().default(true),
  notifyDocuments: boolean().notNull().default(true),
  notifyParts: boolean().notNull().default(true),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  unique().on(table.userId),
]);

export const notifications = pgTable("notifications", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  vehicleId: uuid().notNull(),
  source: text().$type<"service" | "document" | "part">().notNull(),
  sourceId: uuid().notNull(),
  labelEn: text().notNull(),
  labelFa: text().notNull(),
  status: text().$type<"upcoming" | "overdue">().notNull(),
  dueOn: date(),
  dueMileage: integer(),
  readAt: timestamp({ withTimezone: true }),
  ...timestamps(),
}, (table) => [
  unique().on(table.userId, table.source, table.sourceId),
  foreignKey({
    name: "notifications_vehicle_owner_fk",
    columns: [table.userId, table.vehicleId],
    foreignColumns: [vehicles.userId, vehicles.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.readAt),
  check("notifications_source_valid", sql`${table.source} in ('service', 'document', 'part')`),
  check("notifications_status_valid", sql`${table.status} in ('upcoming', 'overdue')`),
]);

export const sessions = pgTable("sessions", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text().notNull().unique(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  index().on(table.expiresAt),
]);

export const vehicles = pgTable("vehicles", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text().notNull(),
  make: text().notNull(),
  model: text().notNull(),
  modelYear: integer(),
  plate: text(),
  vin: text(),
  currentMileage: integer().notNull().default(0),
  photoKey: text(),
  deletedAt: timestamp({ withTimezone: true }),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  unique().on(table.userId, table.id),
  check("vehicles_mileage_nonnegative", sql`${table.currentMileage} >= 0`),
]);

export const vehiclePhotos = pgTable("vehicle_photos", {
  vehicleId: uuid().primaryKey().references(() => vehicles.id, { onDelete: "cascade" }),
  key: text().notNull(),
  contentType: text().notNull(),
  bytes: bytea().notNull(),
});

export const vehicleSpecs = pgTable("vehicle_specs", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  vehicleId: uuid().notNull(),
  fuelType: text(),
  transmission: text(),
  engine: text(),
  color: text(),
  notes: text(),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  foreignKey({
    name: "vehicle_specs_vehicle_id_owner_fk",
    columns: [table.userId, table.vehicleId],
    foreignColumns: [vehicles.userId, vehicles.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.vehicleId),
  unique().on(table.vehicleId),
]);

export const vehicleOdometerLogs = pgTable("vehicle_odometer_logs", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  vehicleId: uuid().notNull(),
  mileage: integer().notNull(),
  recordedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  foreignKey({
    name: "vehicle_odometer_logs_vehicle_id_owner_fk",
    columns: [table.userId, table.vehicleId],
    foreignColumns: [vehicles.userId, vehicles.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.vehicleId),
  index().on(table.userId, table.vehicleId, table.recordedAt),
  check("odometer_mileage_nonnegative", sql`${table.mileage} >= 0`),
]);

export const mechanics = pgTable("mechanics", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text().notNull(),
  phone: text(),
  whatsapp: text(),
  favorite: boolean().notNull().default(false),
  notes: text(),
  deletedAt: timestamp({ withTimezone: true }),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  unique().on(table.userId, table.id),
]);

export const specialties = pgTable("specialties", {
  id: uuid().defaultRandom().primaryKey(),
  code: text().notNull().unique(),
  nameEn: text().notNull(),
  nameFa: text().notNull(),
  ...timestamps(),
});

export const mechanicSpecialties = pgTable("mechanic_specialties", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  mechanicId: uuid().notNull(),
  specialtyId: uuid().notNull().references(() => specialties.id),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  foreignKey({
    name: "mechanic_specialties_mechanic_id_owner_fk",
    columns: [table.userId, table.mechanicId],
    foreignColumns: [mechanics.userId, mechanics.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.mechanicId),
  unique().on(table.mechanicId, table.specialtyId),
]);

export const mechanicLocations = pgTable("mechanic_locations", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  mechanicId: uuid().notNull(),
  address: text(),
  latitude: doublePrecision().notNull(),
  longitude: doublePrecision().notNull(),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  foreignKey({
    name: "mechanic_locations_mechanic_id_owner_fk",
    columns: [table.userId, table.mechanicId],
    foreignColumns: [mechanics.userId, mechanics.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.mechanicId),
  check("mechanic_latitude_range", sql`${table.latitude} between -90 and 90`),
  check("mechanic_longitude_range", sql`${table.longitude} between -180 and 180`),
]);

export const mechanicReviews = pgTable("mechanic_reviews", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  mechanicId: uuid().notNull(),
  rating: integer().notNull(),
  notes: text(),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  foreignKey({
    name: "mechanic_reviews_mechanic_id_owner_fk",
    columns: [table.userId, table.mechanicId],
    foreignColumns: [mechanics.userId, mechanics.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.mechanicId),
  check("mechanic_rating_range", sql`${table.rating} between 1 and 5`),
]);

export const repairOrders = pgTable("repair_orders", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  vehicleId: uuid().notNull(),
  mechanicId: uuid(),
  title: text().notNull(),
  status: repairStatus().notNull().default("new"),
  openedOn: date().notNull(),
  completedOn: date(),
  deletedAt: timestamp({ withTimezone: true }),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  unique().on(table.userId, table.id),
  foreignKey({
    name: "repair_orders_vehicle_id_owner_fk",
    columns: [table.userId, table.vehicleId],
    foreignColumns: [vehicles.userId, vehicles.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.vehicleId),
  foreignKey({
    name: "repair_orders_mechanic_id_owner_fk",
    columns: [table.userId, table.mechanicId],
    foreignColumns: [mechanics.userId, mechanics.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.mechanicId),
  unique().on(table.userId, table.vehicleId, table.id),
]);

export const repairDetails = pgTable("repair_details", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  repairOrderId: uuid().notNull(),
  description: text().notNull(),
  amountRials: bigint({ mode: "bigint" }),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  foreignKey({
    name: "repair_details_repair_order_id_owner_fk",
    columns: [table.userId, table.repairOrderId],
    foreignColumns: [repairOrders.userId, repairOrders.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.repairOrderId),
]);

export const maintenanceTypes = pgTable("maintenance_types", {
  id: uuid().defaultRandom().primaryKey(),
  code: text().notNull().unique(),
  nameEn: text().notNull(),
  nameFa: text().notNull(),
  ...timestamps(),
});

export const maintenanceRecords = pgTable("maintenance_records", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  vehicleId: uuid().notNull(),
  typeId: uuid().references(() => maintenanceTypes.id),
  customName: text(),
  performedOn: date().notNull(),
  mileage: integer(),
  notes: text(),
  deletedAt: timestamp({ withTimezone: true }),
  ...timestamps(),
}, (table) => [
  check("maintenance_record_item_valid", sql`(
    (${table.typeId} is not null and ${table.customName} is null)
    or (${table.typeId} is null and ${table.customName} is not null and char_length(btrim(${table.customName})) between 1 and 120)
  )`),
  index().on(table.userId),
  foreignKey({
    name: "maintenance_records_vehicle_id_owner_fk",
    columns: [table.userId, table.vehicleId],
    foreignColumns: [vehicles.userId, vehicles.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.vehicleId),
]);

export const maintenanceSchedules = pgTable("maintenance_schedules", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  vehicleId: uuid().notNull(),
  typeId: uuid().notNull().references(() => maintenanceTypes.id),
  intervalDays: integer(),
  intervalKm: integer(),
  dueOn: date(),
  dueMileage: integer(),
  deletedAt: timestamp({ withTimezone: true }),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  unique().on(table.userId, table.id),
  foreignKey({
    name: "maintenance_schedules_vehicle_id_owner_fk",
    columns: [table.userId, table.vehicleId],
    foreignColumns: [vehicles.userId, vehicles.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.vehicleId),
  check("maintenance_interval_valid", sql`(${table.intervalDays} is not null or ${table.intervalKm} is not null) and (${table.intervalDays} is null or ${table.intervalDays} > 0) and (${table.intervalKm} is null or ${table.intervalKm} > 0)`),
]);

export const serviceReminders = pgTable("service_reminders", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  maintenanceScheduleId: uuid().notNull(),
  dueOn: date(),
  dueMileage: integer(),
  dismissedAt: timestamp({ withTimezone: true }),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  foreignKey({
    name: "service_reminders_maintenance_schedule_id_owner_fk",
    columns: [table.userId, table.maintenanceScheduleId],
    foreignColumns: [maintenanceSchedules.userId, maintenanceSchedules.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.maintenanceScheduleId),
]);

export const diagnosticRecords = pgTable("diagnostic_records", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  vehicleId: uuid().notNull(),
  recordedOn: date().notNull(),
  code: text(),
  notes: text().notNull(),
  deletedAt: timestamp({ withTimezone: true }),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  foreignKey({
    name: "diagnostic_records_vehicle_id_owner_fk",
    columns: [table.userId, table.vehicleId],
    foreignColumns: [vehicles.userId, vehicles.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.vehicleId),
]);

export const spareParts = pgTable("spare_parts", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text().notNull(),
  partNumber: text(),
  brand: text(),
  notes: text(),
  deletedAt: timestamp({ withTimezone: true }),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  unique().on(table.userId, table.id),
]);

export const vehicleParts = pgTable("vehicle_parts", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  vehicleId: uuid().notNull(),
  sparePartId: uuid().notNull(),
  repairOrderId: uuid(),
  installedOn: date(),
  replacementOn: date(),
  replacementMileage: integer(),
  deletedAt: timestamp({ withTimezone: true }),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  foreignKey({
    name: "vehicle_parts_vehicle_id_owner_fk",
    columns: [table.userId, table.vehicleId],
    foreignColumns: [vehicles.userId, vehicles.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.vehicleId),
  foreignKey({
    name: "vehicle_parts_spare_part_id_owner_fk",
    columns: [table.userId, table.sparePartId],
    foreignColumns: [spareParts.userId, spareParts.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.sparePartId),
  foreignKey({
    name: "vehicle_parts_repair_order_id_owner_fk",
    columns: [table.userId, table.vehicleId, table.repairOrderId],
    foreignColumns: [repairOrders.userId, repairOrders.vehicleId, repairOrders.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.repairOrderId),
]);

export const expenses = pgTable("expenses", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  vehicleId: uuid(),
  repairOrderId: uuid(),
  category: expenseCategory().notNull(),
  amountRials: bigint({ mode: "bigint" }).notNull(),
  occurredOn: date().notNull(),
  notes: text(),
  deletedAt: timestamp({ withTimezone: true }),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  foreignKey({
    name: "expenses_vehicle_id_owner_fk",
    columns: [table.userId, table.vehicleId],
    foreignColumns: [vehicles.userId, vehicles.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.vehicleId),
  foreignKey({
    name: "expenses_repair_order_id_owner_fk",
    columns: [table.userId, table.vehicleId, table.repairOrderId],
    foreignColumns: [repairOrders.userId, repairOrders.vehicleId, repairOrders.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.repairOrderId),
  index().on(table.userId, table.occurredOn),
  check("expense_amount_nonnegative", sql`${table.amountRials} >= 0`),
  check("expense_repair_needs_vehicle", sql`${table.repairOrderId} is null or ${table.vehicleId} is not null`),
]);

export const vehicleDocuments = pgTable("vehicle_documents", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  vehicleId: uuid().notNull(),
  title: text().notNull(),
  kind: documentKind().notNull(),
  expiresOn: date(),
  deletedAt: timestamp({ withTimezone: true }),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  unique().on(table.userId, table.id),
  foreignKey({
    name: "vehicle_documents_vehicle_id_owner_fk",
    columns: [table.userId, table.vehicleId],
    foreignColumns: [vehicles.userId, vehicles.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.vehicleId),
  index().on(table.userId, table.expiresOn),
]);

export const attachments = pgTable("attachments", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  repairOrderId: uuid(),
  vehicleDocumentId: uuid(),
  storageKey: text().notNull().unique(),
  fileName: text().notNull(),
  mimeType: text().notNull(),
  sizeBytes: integer().notNull(),
  kind: text(),
  deletedAt: timestamp({ withTimezone: true }),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  foreignKey({
    name: "attachments_repair_order_id_owner_fk",
    columns: [table.userId, table.repairOrderId],
    foreignColumns: [repairOrders.userId, repairOrders.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.repairOrderId),
  foreignKey({
    name: "attachments_vehicle_document_id_owner_fk",
    columns: [table.userId, table.vehicleDocumentId],
    foreignColumns: [vehicleDocuments.userId, vehicleDocuments.id],
  }).onDelete("cascade"),
  index().on(table.userId, table.vehicleDocumentId),
  check("attachment_one_parent", sql`num_nonnulls(${table.repairOrderId}, ${table.vehicleDocumentId}) = 1`),
  check("attachment_size_positive", sql`${table.sizeBytes} > 0`),
]);

export const auditLogs = pgTable("audit_logs", {
  id: uuid().defaultRandom().primaryKey(),
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  action: text().notNull(),
  resourceType: text().notNull(),
  resourceId: uuid(),
  ...timestamps(),
}, (table) => [
  index().on(table.userId),
  index().on(table.userId, table.createdAt),
]);
