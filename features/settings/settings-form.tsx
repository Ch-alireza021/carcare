"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Preferences } from "./preferences";
import { useRouter } from "@/i18n/navigation";

export function SettingsForm({ preferences }: { preferences: Preferences }) {
  const t = useTranslations("ui");
  const locale = useLocale();
  const router = useRouter();
  const [status, setStatus] = useState<"saving" | "saved" | "failed">();
  const selectClass = "mt-1 block min-h-11 w-full rounded-lg border border-slate-400 px-3";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setStatus("saving");
    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error("Settings update failed");
      if (values.locale !== locale) {
        router.replace("/settings", { locale: values.locale === "en" ? "en" : "fa" });
        return;
      }
      setStatus("saved");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <form className="max-w-md space-y-4 rounded-xl bg-white p-5" onSubmit={submit}>
      <label className="block text-sm">
        {t("language")}
        <select name="locale" className={selectClass} defaultValue={preferences.locale}>
          <option value="fa">فارسی</option>
          <option value="en">English</option>
        </select>
      </label>
      <label className="block text-sm">
        {t("calendar")}
        <select name="calendar" className={selectClass} defaultValue={preferences.calendar}>
          <option value="jalali">{t("jalali")}</option>
          <option value="gregorian">{t("gregorian")}</option>
        </select>
      </label>
      <label className="block text-sm">
        {t("currency")}
        <select name="currencyDisplay" className={selectClass} defaultValue={preferences.currencyDisplay}>
          <option value="toman">{t("toman")}</option>
          <option value="rial">{t("rial")}</option>
        </select>
      </label>
      <button disabled={status === "saving"} className="min-h-11 rounded-lg bg-[var(--accent)] px-4 font-semibold">
        {t(status === "saving" ? "saving" : "save")}
      </button>
      {status && status !== "saving" && <p role="status">{t(status)}</p>}
    </form>
  );
}
