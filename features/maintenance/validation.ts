import { z } from "zod";
import { maximumMileage } from "@/features/vehicles/validation";

const customNameSchema = z.string().trim().min(1).max(120);

const serviceDetails = z.object({
  performedOn: z.iso.date().refine((value) => value >= "1900-01-01" && value <= "2199-12-31"),
  mileage: z.number().int().min(0).max(maximumMileage).nullable(),
  intervalDays: z.number().int().min(1).max(3650).nullable(),
  intervalKm: z.number().int().min(1).max(maximumMileage).nullable(),
  scheduleMode: z.enum(["keep", "set", "stop"]),
  notes: z.string().trim().max(2000),
}).refine((value) => {
  if (value.scheduleMode !== "set") return value.intervalDays === null && value.intervalKm === null;
  if (value.intervalKm === null) return value.intervalDays !== null;
  return value.mileage !== null && value.mileage + value.intervalKm <= maximumMileage;
});

export type MaintenanceValues = z.infer<typeof maintenanceSchema>;

export const maintenanceSchema = serviceDetails.and(z.union([
  z.object({ typeId: z.uuid(), customName: z.null().optional() }),
  z.object({ typeId: z.null(), customName: customNameSchema, scheduleMode: z.literal("keep") }),
]));

export const createMaintenanceSchema = z.union([
  serviceDetails.and(z.object({
    typeIds: z.array(z.uuid()).max(50).refine((ids) => new Set(ids).size === ids.length),
    customName: customNameSchema.nullable(),
  })).refine(({ typeIds, customName, scheduleMode }) =>
    typeIds.length > 0 || (customName !== null && scheduleMode === "keep")),
  maintenanceSchema.transform(({ typeId, customName, ...details }) => ({
    ...details, typeIds: typeId ? [typeId] : [], customName: customName ?? null,
  })),
]);

export type MaintenanceCreateValues = z.infer<typeof createMaintenanceSchema>;
