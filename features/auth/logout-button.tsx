"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

export function LogoutButton() {
  const locale = useLocale();
  const t = useTranslations("ui");
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    setFailed(false);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout request failed");
      // Discard any cached routes from the signed-in session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/${locale}/login`);
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <div className="relative">
      {failed && <span role="alert" className="absolute end-0 top-full z-10 mt-2 w-40 rounded-lg border border-red-200 bg-white p-2 text-xs text-red-800 shadow-sm">{t("failed")}</span>}
      <button type="button" disabled={pending} onClick={logout}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-slate-100 hover:bg-white/10 focus-visible:outline-[var(--accent)] disabled:opacity-60 sm:px-3">
        <LogOut aria-hidden="true" size={17} className="rtl:scale-x-[-1]" />
        <span className="sr-only sm:not-sr-only">{t("logout")}</span>
      </button>
    </div>
  );
}
