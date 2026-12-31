import { z } from "zod";
import { recordsPerPage } from "@/lib/list-pagination";

export const activityKinds = ["odometer", "repairs", "maintenance"] as const;
export const activityPageSize = recordsPerPage;

const date = z.iso.date().refine((value) => !value.startsWith("0000-"));
const kind = z.enum(activityKinds);

export function readActivityFilters(search: Record<string, string | string[] | undefined>) {
  const q = typeof search.q === "string" ? search.q.trim().slice(0, 100) : "";
  const from = date.safeParse(search.from).data ?? "";
  const to = date.safeParse(search.to).data ?? "";
  const page = typeof search.page === "string" && /^\d{1,8}$/.test(search.page)
    ? Math.max(1, Number(search.page)) : 1;
  return { q, from, to, kind: kind.safeParse(search.kind).data ?? "", page };
}

export type ActivityFilters = ReturnType<typeof readActivityFilters>;
