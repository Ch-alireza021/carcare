import { z } from "zod";

export const preferencesSchema = z.object({
  locale: z.enum(["fa", "en"]),
  calendar: z.enum(["jalali", "gregorian"]),
  currencyDisplay: z.enum(["toman", "rial"]),
});

export type Preferences = z.infer<typeof preferencesSchema>;
