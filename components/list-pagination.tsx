"use client";

import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { asciiDateDigits } from "./persian-calendar";

type PageNavigation =
  | { query: string; pageKey?: string; anchor?: string }
  | { onPageChange: (page: number) => void };

const control = "inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-md px-1 text-xs font-medium tabular-nums";
const interactive = `${control} text-slate-700 hover:bg-orange-100 hover:text-orange-950 disabled:text-slate-400 disabled:hover:bg-transparent`;

function pageNumbers(page: number, total: number) {
  const start = Math.max(2, Math.min(page - 1, total - 3));
  const stop = Math.min(total - 1, Math.max(page + 1, 4));
  const numbers = [1];
  for (let value = start; value <= stop; value++) numbers.push(value);
  numbers.push(total);
  return numbers;
}

export function ListPagination({ page, total, navigation, label }: {
  page: number;
  total: number;
  navigation: PageNavigation;
  label?: string;
}) {
  const t = useTranslations("recordList");
  const format = useFormatter();
  const router = useRouter();
  const [target, setTarget] = useState("");
  const [invalid, setInvalid] = useState(false);

  if (total < 2) return null;

  function href(value: number) {
    if (!("query" in navigation)) return "";
    const params = new URLSearchParams(navigation.query);
    const pageKey = navigation.pageKey ?? "page";
    if (value > 1) params.set(pageKey, String(value));
    else params.delete(pageKey);
    return `?${params}${navigation.anchor ? `#${navigation.anchor}` : ""}`;
  }

  function go(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const digits = asciiDateDigits(target).trim();
    const value = Number(digits);
    if (!/^\d+$/.test(digits) || !Number.isSafeInteger(value) || value < 1 || value > total) {
      setInvalid(true);
      return;
    }
    setTarget("");
    setInvalid(false);
    if ("onPageChange" in navigation) navigation.onPageChange(value);
    else router.push(href(value));
  }

  function pageControl(value: number, accessibleName: string, content: ReactNode) {
    return "onPageChange" in navigation
      ? <button type="button" className={interactive} aria-label={accessibleName} onClick={() => navigation.onPageChange(value)}>{content}</button>
      : <Link href={href(value)} className={interactive} aria-label={accessibleName} prefetch={false}>{content}</Link>;
  }

  return (
    <nav aria-label={label ?? t("pagination")} className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-slate-200 py-1.5">
      <p className="shrink-0 text-xs tabular-nums text-slate-600" aria-live="polite">
        {t("page", { page: format.number(page), total: format.number(total) })}
      </p>
      <ul className="flex flex-wrap items-center justify-center gap-0.5">
        <li className="flex">{page > 1 ? pageControl(page - 1, t("previous"), <ChevronLeft size={14} aria-hidden="true" className="rtl:rotate-180" />)
          : <button type="button" disabled aria-label={t("previous")} className={interactive}><ChevronLeft size={14} aria-hidden="true" className="rtl:rotate-180" /></button>}</li>
        {pageNumbers(page, total).map((value, index, numbers) => {
          const name = t("pageNumber", { page: format.number(value) });
          return (
            <li key={value} className="flex shrink-0 items-center gap-0.5">
              {index > 0 && value - numbers[index - 1] > 1 && <span aria-hidden="true" className="px-0.5 text-xs text-slate-500">…</span>}
              {value === page ? <span aria-current="page" aria-label={name}
                className={`${control} bg-slate-900 text-white`}>{format.number(value)}</span>
                : pageControl(value, name, format.number(value))}
            </li>
          );
        })}
        <li className="flex">{page < total ? pageControl(page + 1, t("next"), <ChevronRight size={14} aria-hidden="true" className="rtl:rotate-180" />)
          : <button type="button" disabled aria-label={t("next")} className={interactive}><ChevronRight size={14} aria-hidden="true" className="rtl:rotate-180" /></button>}</li>
      </ul>
      <form onSubmit={go} className="flex shrink-0 items-center gap-1">
        <input type="text" inputMode="numeric" value={target} placeholder={t("pageInput")}
          aria-label={t("goToPage")} aria-invalid={invalid} onChange={(event) => {
            const input = event.target.value.trim();
            const digits = asciiDateDigits(input);
            if (!/^\d*$/.test(digits)) return;
            setTarget(Number(digits) > total ? format.number(total, { useGrouping: false }) : input);
            setInvalid(false);
          }} className="h-7 w-12 rounded-md border border-slate-300 bg-white px-1 text-center text-xs aria-[invalid=true]:border-red-600" />
        <button aria-label={t("go")} className={`${control} bg-orange-100 text-orange-950 hover:bg-orange-200`}>
          <ArrowRight size={13} aria-hidden="true" className="rtl:rotate-180" />
        </button>
      </form>
      {invalid && <p role="alert" className="basis-full text-center text-xs text-red-800">{t("invalidPage", { total: format.number(total) })}</p>}
    </nav>
  );
}
