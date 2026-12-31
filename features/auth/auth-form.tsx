"use client";

import { ValidatedField, ValidatedForm } from "@/components/validated-form";
import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { PageHeading } from "@/components/page-heading";
import { Link } from "@/i18n/navigation";

const inputClass = "mt-1 min-h-11 w-full rounded-lg border border-slate-400 px-3 py-2";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const locale = useLocale();
  const t = useTranslations("ui");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<"invalid" | "credentials" | "unavailableEmail" | "rateLimited" | "failed">();
  const registering = mode === "register";
  const alternate = registering ? "login" : "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setPending(true);
    setError(undefined);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-carcare-locale": locale },
        body: JSON.stringify(values),
      });
      if (response.ok) {
        // Discard any cached routes from the previous identity.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign(`/${locale}`);
        return;
      }
      const errors = { 400: "invalid", 401: "credentials", 409: "unavailableEmail", 429: "rateLimited" } as const;
      setError(errors[response.status as keyof typeof errors] ?? "failed");
    } catch {
      setError("failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mx-auto max-w-md space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
      <PageHeading>{t(mode)}</PageHeading>
      {error && <p role="alert" className="text-sm text-red-800">{t(error)}</p>}
      <ValidatedForm className="space-y-4" onSubmit={submit} aria-busy={pending}>
        {registering && (
          <label className="block text-sm">
            {t("name")}
            <ValidatedField>
              <input name="name" autoComplete="name" required maxLength={100} className={inputClass} />
            </ValidatedField>
          </label>
        )}
        <label className="block text-sm">
          {t("email")}
          <ValidatedField>
            <input required name="email" type="email" autoComplete="email" maxLength={254} dir="ltr" className={inputClass} />
          </ValidatedField>
        </label>
        <label className="block text-sm">
          {t("password")}
          <ValidatedField>
            <input required name="password" type="password" minLength={registering ? 12 : undefined} maxLength={128} autoComplete={registering ? "new-password" : "current-password"} dir="ltr" className={inputClass} />
          </ValidatedField>
        </label>
        {registering && <p className="text-sm text-slate-600">{t("passwordHint")}</p>}
        <button disabled={pending} className="min-h-11 w-full rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-60">
          {t(pending ? "saving" : mode)}
        </button>
      </ValidatedForm>
      <Link href={`/${alternate}`} className="inline-block text-sm font-semibold text-orange-800 underline">{t(alternate)}</Link>
    </section>
  );
}
