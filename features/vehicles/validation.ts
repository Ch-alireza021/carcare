import { z } from "zod";

export const vehicleIdSchema = z.uuid();
export const vehicleValuesSchema = z.object({
  name: z.string().trim().min(1).max(100),
  make: z.string().trim().min(1).max(100),
  model: z.string().trim().min(1).max(100),
  modelYear: z.number().int().min(1886).max(2100).nullable(),
  plate: z.string().trim().max(32),
});
export const newVehicleSchema = vehicleValuesSchema.extend({
  currentMileage: z.number().int().min(0).max(2_147_483_647),
});
