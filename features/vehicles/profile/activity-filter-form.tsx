"use client";

import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";
import { DateField } from "@/components/date-field";
import { ValidatedField, ValidatedForm } from "@/components/validated-form";
import { Link, useRouter } from "@/i18n/navigation";
import { activityKinds, type ActivityFilters } from "./activity-filters";

const fieldClass = "mt-1 block w-full min-w-0 px-3 py-2";

export function ActivityFilterForm({ filters, path }: { filters: ActivityFilters; path: string }) {
  const t = useTranslations("activity");
  const router = useRouter();
  const [from, setFrom] = useState(filters.from);
  const [pending, startTransition] = useTransition();

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new URLSearchParams();
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string" && value.trim()) query.set(name, value.trim());
    }
    const search = query.toString();
    startTransition(() => router.push(search ? `${path}?${search}` : path, { scroll: false }));
  }

  return (
    <ValidatedForm aria-label={t("filters")} aria-busy={pending} method="get" onSubmit={apply}
      className="space-y-3 border-t border-slate-200 p-3 sm:p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="min-w-0 text-sm font-medium">{t("search")}
          <ValidatedField>
            <input type="search" name="q" dir="auto" maxLength={100} defaultValue={filters.q}
              placeholder={t("searchPlaceholder")} className={fieldClass} />
          </ValidatedField>
        </label>
        <label className="min-w-0 text-sm font-medium">{t("type")}
          <select name="kind" defaultValue={filters.kind} className={fieldClass}>
            <option value="">{t("allTypes")}</option>
            {activityKinds.map((kind) => <option key={kind} value={kind}>{t(kind)}</option>)}
          </select>
        </label>
        <DateField name="from" label={t("from")} defaultValue={filters.from} onDateChange={setFrom} className={fieldClass} />
        <DateField name="to" label={t("to")} defaultValue={filters.to} min={from || undefined} className={fieldClass} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button disabled={pending} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-70">
          <Search size={16} aria-hidden="true" />{t("apply")}
        </button>
        {(filters.q || filters.from || filters.to || filters.kind) && (
          <Link href={path} scroll={false} className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-slate-200">
            {t("clear")}
          </Link>
        )}
      </div>
    </ValidatedForm>
  );
}
