import { z } from "zod";

export const reportKinds = ["maintenance", "repairs", "expenses", "mechanics", "parts", "odometer"] as const;
export const reportKindSchema = z.enum(reportKinds);
export const reportFormatSchema = z.enum(["pdf", "xlsx"]);
export type ReportKind = z.infer<typeof reportKindSchema>;
