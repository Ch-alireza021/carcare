import { z } from "zod";

export const vehicleIdSchema = z.uuid();
export const maximumMileage = 2_147_483_647;
const mileageSchema = z.number().int().min(0).max(maximumMileage);
export const odometerSchema = z.object({ mileage: mileageSchema });
export const vehicleValuesSchema = z.object({
  name: z.string().trim().min(1).max(100),
  make: z.string().trim().min(1).max(100),
  model: z.string().trim().min(1).max(100),
  modelYear: z.number().int().min(1886).max(2100).nullable(),
  plate: z.string().trim().max(32),
});
export const newVehicleSchema = vehicleValuesSchema.extend({
  currentMileage: mileageSchema,
});
