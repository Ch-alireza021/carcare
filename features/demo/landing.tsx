import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { DemoButton } from "./demo-button";

export async function Landing() {
  const [t, ui] = await Promise.all([getTranslations("landing"), getTranslations("ui")]);
  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-[var(--graphite)] px-6 py-10 text-white sm:px-10 lg:px-14 lg:py-16">
        <h1 className="max-w-3xl text-3xl font-bold leading-tight sm:text-5xl">{t("title")}</h1>
        <p className="mt-4 max-w-xl leading-7 text-slate-200">{t("description")}</p>
        <div className="mt-6 flex flex-wrap items-start gap-3">
          {process.env.DEMO_ENABLED === "true" && <DemoButton />}
          <Link href="/register" className="inline-flex min-h-11 items-center rounded-lg border border-white/40 px-4 py-2 font-semibold">
            {ui("register")}
          </Link>
        </div>
      </section>
      <ul className="grid gap-3 lg:grid-cols-3">
        {(["maintenance", "expenses", "reports"] as const).map((feature) => (
          <li key={feature} className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-bold">{t(`${feature}Title`)}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-700">{t(`${feature}Description`)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
