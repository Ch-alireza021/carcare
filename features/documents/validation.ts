import { z } from "zod";

export const documentKinds = ["insurance", "registration", "inspection", "purchase", "repair_invoice", "other"] as const;
export const documentSchema = z.object({
  title: z.string().trim().min(1).max(120),
  kind: z.enum(documentKinds),
  expiresOn: z.iso.date().nullable(),
});
export type DocumentValues = z.infer<typeof documentSchema>;
