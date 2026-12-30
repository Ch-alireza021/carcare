"use client";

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
      className="rounded-lg border border-white/25 px-3 py-2 text-sm"
    >
      {alternate === "en" ? "English" : "فارسی"}
    </Link>
  );
}
