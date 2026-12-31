import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { z } from "zod";
import { recordsPerPage } from "@/lib/list-pagination";
import { matchesRecordSearch, recordSearchTerms } from "@/lib/record-search";
import { ListPagination } from "./list-pagination";
import { RecordFilterForm, type RecordFilterOption } from "./record-filter-form";
import { RecordFilterPanel } from "./record-filter-panel";

export type ListSearch = Record<string, string | string[] | undefined>;

const isoDay = z.iso.date().refine((value) => !value.startsWith("0000-"));

export async function SearchableRecords<T>({ records, search = {}, scope, label, empty, keywords, day, category, children }: {
  records: readonly T[];
  search?: ListSearch;
  scope?: string;
  label?: string;
  empty: ReactNode;
  keywords: (record: T) => readonly (string | number | null | undefined)[];
  day?: (record: T) => string | null;
  category?: { label: string; options: RecordFilterOption[]; values: (record: T) => readonly string[] };
  children: (records: readonly T[]) => ReactNode;
}) {
  const [t, format] = await Promise.all([getTranslations("recordList"), getFormatter()]);
  const key = (name: string) => scope ? `${scope}${name[0].toUpperCase()}${name.slice(1)}` : name;
  const queryKey = key("q");
  const pageKey = key("page");
  const fromKey = key("from");
  const toKey = key("to");
  const categoryKey = key("type");
  const queryValue = search[queryKey];
  const pageValue = search[pageKey];
  const query = typeof queryValue === "string" ? queryValue.trim().slice(0, 100) : "";
  const from = day ? isoDay.safeParse(search[fromKey]).data ?? "" : "";
  const to = day ? isoDay.safeParse(search[toKey]).data ?? "" : "";
  const selected = category?.options.find(({ value }) => value === search[categoryKey])?.value ?? "";
  const terms = recordSearchTerms(query);
  const hasFilters = Boolean(query || from || to || selected);
  const matches = hasFilters ? records.filter((record) => {
    if (selected && !category?.values(record).includes(selected)) return false;
    if (from || to) {
      const date = day?.(record);
      if (!date || (from && date < from) || (to && date > to)) return false;
    }
    return !terms.length || matchesRecordSearch(terms, keywords(record));
  }) : records;
  const pages = Math.max(1, Math.ceil(matches.length / recordsPerPage));
  const requested = typeof pageValue === "string" && /^\d{1,8}$/.test(pageValue) ? Number(pageValue) : 1;
  const page = Math.min(pages, Math.max(1, requested));
  const start = (page - 1) * recordsPerPage;
  const retained = new URLSearchParams();
  for (const [key, values] of Object.entries(search)) {
    if (values === undefined || [queryKey, pageKey, fromKey, toKey, categoryKey].includes(key)) continue;
    for (const value of Array.isArray(values) ? values : [values]) retained.append(key, value);
  }

  function pageHref(target: number) {
    const params = new URLSearchParams(retained);
    if (query) params.set(queryKey, query);
    if (from) params.set(fromKey, from);
    if (to) params.set(toKey, to);
    if (selected) params.set(categoryKey, selected);
    if (target > 1) params.set(pageKey, String(target));
    return `?${params}`;
  }

  if (!records.length && !hasFilters) return empty;

  return (
    <div className="space-y-3">
      <RecordFilterPanel key={JSON.stringify([query, from, to, selected])} label={label ? t("filtersIn", { label }) : t("filters")}>
        <RecordFilterForm entries={Array.from(retained)}
          search={{ name: queryKey, value: query, label: label ? t("searchIn", { label }) : t("search") }}
          dates={day ? { from, to, fromName: fromKey, toName: toKey } : undefined}
          category={category ? { name: categoryKey, value: selected, label: category.label, options: category.options } : undefined} />
      </RecordFilterPanel>
      {matches.length ? children(matches.slice(start, start + recordsPerPage)) :
        <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-700">{t("noMatches")}</p>}
      <ListPagination label={t("pagination")} status={t("page", { page: format.number(page), total: format.number(pages) })}
        previous={page > 1 ? { href: pageHref(page - 1), label: t("previous") } : undefined}
        next={page < pages ? { href: pageHref(page + 1), label: t("next") } : undefined} />
    </div>
  );
}
