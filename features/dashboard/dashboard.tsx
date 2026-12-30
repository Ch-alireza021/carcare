import { useTranslations } from "next-intl";
import { PageHeading } from "@/components/page-heading";
import { Link } from "@/i18n/navigation";

export function Dashboard() {
  const nav = useTranslations("nav");
  const ui = useTranslations("ui");

  return (
    <div className="space-y-5">
      <PageHeading>{nav("dashboard")}</PageHeading>
      <section className="rounded-2xl bg-[var(--graphite)] p-6 text-white sm:p-9">
        <h2 className="text-xl font-bold">{ui("garage")}</h2>
        <p className="mt-3 max-w-lg text-sm leading-7 text-slate-200">{ui("dashboard")}</p>
        <Link href="/vehicles" className="mt-6 inline-block rounded-lg bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-slate-950">
          {nav("vehicles")}
        </Link>
      </section>
    </div>
  );
}
