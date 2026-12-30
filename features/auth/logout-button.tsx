"use client";

import { useState } from "react";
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
    <div className="flex items-center gap-2">
      {failed && <span role="alert" className="text-xs">{t("failed")}</span>}
      <button type="button" disabled={pending} onClick={logout} className="min-h-11 text-sm">{t("logout")}</button>
    </div>
  );
}
