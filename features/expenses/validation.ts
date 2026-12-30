import { z } from "zod";

export const expenseCategories = ["repairs", "maintenance", "spare_parts", "fuel", "insurance", "inspection", "washing", "taxes_and_fees", "other"] as const;
export const expenseSchema = z.object({
  vehicleId: z.uuid().nullable(),
  category: z.enum(expenseCategories),
  amountRials: z.string().regex(/^\d{1,15}$/),
  occurredOn: z.iso.date(),
  notes: z.string().trim().max(2000),
});

export type ExpenseValues = z.infer<typeof expenseSchema>;
