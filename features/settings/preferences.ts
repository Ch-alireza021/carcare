import { z } from "zod";

export const preferencesSchema = z.object({
  locale: z.enum(["fa", "en"]),
  calendar: z.enum(["jalali", "gregorian"]),
  currencyDisplay: z.enum(["toman", "rial"]),
  notifyService: z.boolean(),
  notifyDocuments: z.boolean(),
  notifyParts: z.boolean(),
});

export type Preferences = z.infer<typeof preferencesSchema>;

export const preferencesUpdateSchema = preferencesSchema.partial({
  notifyService: true, notifyDocuments: true, notifyParts: true,
});
export type PreferencesUpdate = z.infer<typeof preferencesUpdateSchema>;
