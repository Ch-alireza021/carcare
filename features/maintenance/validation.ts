import { z } from "zod";
import { maximumMileage } from "@/features/vehicles/validation";

export const maintenanceSchema = z.object({
  typeId: z.uuid(),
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
