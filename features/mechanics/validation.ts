import { z } from "zod";

export const mechanicIdSchema = z.uuid();
export const mechanicSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().regex(/^[+0-9 ()-]{0,30}$/),
  whatsapp: z.string().trim().regex(/^(?:\+?[0-9]{7,15})?$/),
  favorite: z.boolean(),
  notes: z.string().trim().max(2000),
  specialties: z.array(z.uuid()).max(10).refine((ids) => new Set(ids).size === ids.length),
  location: z.object({
    address: z.string().trim().max(300),
    latitude: z.number().min(-85.05).max(85.05),
    longitude: z.number().min(-180).max(180),
  }).nullable(),
});

export type MechanicValues = z.infer<typeof mechanicSchema>;
