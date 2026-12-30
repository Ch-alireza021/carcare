"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";

export function DemoButton() {
  const locale = useLocale();
  const t = useTranslations("landing");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<"demoError" | "demoRateLimited">();

  async function begin() {
    setPending(true);
    setError(undefined);
    try {
      const response = await fetch("/api/demo", { method: "POST", headers: { "x-carcare-locale": locale } });
      if (response.ok) {
        window.location.reload();
        return;
      }
      setError(response.status === 429 ? "demoRateLimited" : "demoError");
    } catch {
      setError("demoError");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={begin} disabled={pending}
        className="min-h-11 rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-slate-950 disabled:opacity-60">
        {t(pending ? "demoLoading" : "tryDemo")}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-orange-200">{t(error)}</p>}
    </div>
  );
}
