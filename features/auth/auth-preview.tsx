import { useTranslations } from "next-intl";
import { PageHeading } from "@/components/page-heading";
import { Link } from "@/i18n/navigation";

const inputClass = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 opacity-70";

export function AuthPreview({ mode }: { mode: "login" | "register" }) {
  const ui = useTranslations("ui");
  const registering = mode === "register";
  const alternate = registering ? "login" : "register";

  return (
    <section className="mx-auto max-w-md space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
      <PageHeading>{ui(mode)}</PageHeading>
      <p id="account-preview" className="text-sm text-slate-600">{ui("preview")}</p>
      <form className="space-y-4" aria-describedby="account-preview">
        <fieldset disabled className="space-y-4">
          {registering && (
            <label className="block text-sm">
              {ui("name")}
              <input name="name" autoComplete="name" className={inputClass} />
            </label>
          )}
          <label className="block text-sm">
            {ui("email")}
            <input name="email" type="email" autoComplete="email" dir="ltr" className={inputClass} />
          </label>
          <label className="block text-sm">
            {ui("password")}
            <input name="password" type="password" autoComplete={registering ? "new-password" : "current-password"} dir="ltr" className={inputClass} />
          </label>
          <button type="submit" className="w-full rounded-lg bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">{ui(mode)}</button>
        </fieldset>
      </form>
      <Link href={`/${alternate}`} className="inline-block text-sm font-semibold text-orange-800 underline">{ui(alternate)}</Link>
    </section>
  );
}
