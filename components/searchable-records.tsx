import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { z } from "zod";
import { recordsPerPage } from "@/lib/list-pagination";
import { matchesRecordSearch, recordSearchTerms } from "@/lib/record-search";
import { ListPagination } from "./list-pagination";
import { RecordFilterForm, type RecordFilterOption } from "./record-filter-form";
import { RecordFilterPanel } from "./record-filter-panel";
import { RecordQuickSearch } from "./record-quick-search";

export type ListSearch = Record<string, string | string[] | undefined>;

const isoDay = z.iso.date().refine((value) => !value.startsWith("0000-"));

export async function SearchableRecords<T>({ records, search = {}, scope, label, empty, keywords, day, category, toolbar, children }: {
  records: readonly T[];
  search?: ListSearch;
  scope?: string;
  label?: string;
  empty: ReactNode;
  keywords: (record: T) => readonly (string | number | null | undefined)[];
  day?: (record: T) => string | null;
  category?: { label: string; options: RecordFilterOption[]; values: (record: T) => readonly string[] };
  toolbar?: { searchLabel: string; action?: ReactNode; embedded?: boolean };
  children: (records: readonly T[]) => ReactNode;
}) {
  const t = await getTranslations("recordList");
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

  const params = new URLSearchParams(retained);
  if (query) params.set(queryKey, query);
  if (from) params.set(fromKey, from);
  if (to) params.set(toKey, to);
  if (selected) params.set(categoryKey, selected);

  if (!records.length && !hasFilters && !toolbar) return empty;

  const searchLabel = toolbar?.searchLabel ?? (label ? t("searchIn", { label }) : t("search"));
  const filterLayout = toolbar?.action
    ? "col-span-full xl:col-span-1 xl:open:col-span-full xl:open:row-start-2"
    : "col-span-full sm:col-span-1 sm:open:col-span-full sm:open:row-start-2";
  const filters = (
    <RecordFilterPanel key={JSON.stringify([query, from, to, selected])} label={label ? t("filtersIn", { label }) : t("filters")}
      className={toolbar ? filterLayout : undefined}>
      <RecordFilterForm entries={Array.from(retained)}
        search={{ name: queryKey, value: query, label: searchLabel }}
        dates={day ? { from, to, fromName: fromKey, toName: toKey } : undefined}
        category={category ? { name: categoryKey, value: selected, label: category.label, options: category.options } : undefined} />
    </RecordFilterPanel>
  );

  return (
    <div className="space-y-3">
      {toolbar ? (
        <div className={`grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 xl:gap-3 ${toolbar.action ? "xl:grid-cols-[minmax(0,1fr)_auto_auto]" : ""} ${toolbar.embedded ? "" : "workspace-panel p-3"}`}>
          <RecordQuickSearch name={queryKey} value={query} label={searchLabel} params={params} className="col-span-full sm:col-span-1" />
          {toolbar.action && <div className="col-start-1 sm:col-start-2 sm:row-start-1 xl:col-start-3">{toolbar.action}</div>}
          {filters}
        </div>
      ) : filters}
      {matches.length ? children(matches.slice(start, start + recordsPerPage)) :
        hasFilters ? <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-700">{t("noMatches")}</p> : empty}
      <ListPagination page={page} total={pages} navigation={{ query: params.toString(), pageKey }} />
    </div>
  );
}
