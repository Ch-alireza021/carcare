import { z } from "zod";

export const repairStatuses = ["new", "in_progress", "waiting_for_parts", "completed", "cancelled"] as const;

export const repairSchema = z.object({
  title: z.string().trim().min(1).max(120),
  status: z.enum(repairStatuses),
  openedOn: z.iso.date(),
  completedOn: z.iso.date().nullable(),
  description: z.string().trim().max(2000),
  amountRials: z.string().regex(/^\d{1,15}$/).nullable(),
}).refine(({ openedOn, completedOn, status }) =>
  status === "completed" ? !!completedOn && completedOn >= openedOn : completedOn === null);

export type RepairValues = z.infer<typeof repairSchema>;
