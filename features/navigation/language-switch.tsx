"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

export function LanguageSwitch() {
  const alternate = useLocale() === "fa" ? "en" : "fa";

  return (
    <Link
      href={usePathname()}
      locale={alternate}
      lang={alternate}
      className="rounded-lg border border-white/25 px-3 py-2 text-sm"
    >
      {alternate === "en" ? "English" : "فارسی"}
    </Link>
  );
}
