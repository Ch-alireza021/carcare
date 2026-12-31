"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";
import { DateField } from "./date-field";
import { ValidatedField, ValidatedForm } from "./validated-form";

export type RecordFilterOption = { value: string; label: string };

const fieldClass = "mt-1 block min-h-11 w-full min-w-0 px-3 py-2";

export function RecordFilterForm({ entries, search, dates, category, label }: {
  entries: [string, string][];
  search: { name: string; value: string; label: string; placeholder?: string };
  dates?: { from: string; to: string; fromName: string; toName: string };
  category?: { name: string; value: string; label: string; allLabel?: string; options: RecordFilterOption[] };
  label?: string;
}) {
  const t = useTranslations("activity");
  const list = useTranslations("recordList");
  const router = useRouter();
  const path = usePathname();
  const [from, setFrom] = useState(dates?.from ?? "");
  const [pending, startTransition] = useTransition();
  const hasFilters = Boolean(search.value || dates?.from || dates?.to || category?.value);
  const retained = new URLSearchParams(entries).toString();

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new URLSearchParams(entries);
    const values = new FormData(event.currentTarget);
    for (const name of [search.name, dates?.fromName, dates?.toName, category?.name]) {
      if (!name) continue;
      const value = values.get(name);
      if (typeof value === "string" && value.trim()) query.set(name, value.trim());
    }
    startTransition(() => router.push(query.size ? `${path}?${query}` : path, { scroll: false }));
  }

  return (
    <ValidatedForm aria-label={label ?? list("filters")} aria-busy={pending} method="get" onSubmit={apply}
      className="space-y-3 border-t border-slate-200 p-3 sm:p-4">
      {entries.map(([key, value], index) => <input key={index} type="hidden" name={key} value={value} />)}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={`min-w-0 text-sm font-medium ${category ? "" : "sm:col-span-2"}`}>
          {search.label}
          <ValidatedField>
            <input type="search" dir="auto" name={search.name} maxLength={100} defaultValue={search.value}
              placeholder={search.placeholder} className={fieldClass} />
          </ValidatedField>
        </label>
        {category && <label className="min-w-0 text-sm font-medium">{category.label}
          <select name={category.name} defaultValue={category.value} className={fieldClass}>
            <option value="">{category.allLabel ?? list("allTypes")}</option>
            {category.options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>}
        {dates && <>
          <DateField name={dates.fromName} label={t("from")} defaultValue={dates.from} onDateChange={setFrom} className={fieldClass} />
          <DateField name={dates.toName} label={t("to")} defaultValue={dates.to} min={from || undefined} className={fieldClass} />
        </>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button disabled={pending} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-70">
          <Search size={16} aria-hidden="true" />{t("apply")}
        </button>
        {hasFilters && <Link href={retained ? `${path}?${retained}` : path} scroll={false}
          className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-slate-200">{t("clear")}</Link>}
      </div>
    </ValidatedForm>
  );
}
