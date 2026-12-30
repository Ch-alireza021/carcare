"use client";

import { Languages } from "lucide-react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, usePathname } from "@/i18n/navigation";

export function LanguageSwitch() {
  const alternate = useLocale() === "fa" ? "en" : "fa";
  const pathname = usePathname();
  const query = useSearchParams().toString();

  return (
    <Link
      href={query ? `${pathname}?${query}` : pathname}
      locale={alternate}
      lang={alternate}
      className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-white/20 px-2 text-sm font-semibold text-slate-100 hover:bg-white/10 focus-visible:outline-[var(--accent)] sm:px-3"
    >
      <Languages aria-hidden="true" size={17} className="shrink-0" />
      <span className="sr-only min-[420px]:not-sr-only">{alternate === "en" ? "English" : "فارسی"}</span>
    </Link>
  );
}
