import { z } from "zod";
import { maximumMileage } from "@/features/vehicles/validation";

export const partSchema = z.object({
  name: z.string().trim().min(1).max(120),
  brand: z.string().trim().max(100),
  partNumber: z.string().trim().max(80),
  notes: z.string().trim().max(2000),
  installedOn: z.iso.date().nullable(),
  replacementOn: z.iso.date().nullable(),
  replacementMileage: z.number().int().min(0).max(maximumMileage).nullable(),
  repairOrderId: z.uuid().nullable(),
}).refine((value) => !value.installedOn || !value.replacementOn || value.replacementOn >= value.installedOn);

export type PartValues = z.infer<typeof partSchema>;
