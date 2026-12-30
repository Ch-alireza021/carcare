import { getTranslations } from "next-intl/server";
import { PageHeading } from "@/components/page-heading";
import { Link } from "@/i18n/navigation";
import { readDashboard } from "./server/summary";
import { readPreferences } from "@/features/settings/server/preferences";

export async function Dashboard({ userId, locale }: { userId?: string; locale: "fa" | "en" }) {
  const nav = await getTranslations("nav");
  const ui = await getTranslations("ui");
  if (userId) {
    const [data, preferences] = await Promise.all([readDashboard(userId), readPreferences(userId, locale)]);
    const number = new Intl.NumberFormat(locale);
    const date = new Intl.DateTimeFormat(locale, {
      calendar: preferences.calendar === "jalali" ? "persian" : "gregory",
      month: "short", year: "numeric", timeZone: "UTC",
    });
    const currency = preferences.currencyDisplay;
    const ten = BigInt(10);
    const separator = number.formatToParts(0.1).find((part) => part.type === "decimal")?.value ?? ".";
    function money(rials: bigint) {
      if (currency === "rial") return `${number.format(rials)} ${ui(currency)}`;
      const remainder = rials % ten;
      const fraction = remainder ? separator + number.format(remainder) : "";
      return `${number.format(rials / ten)}${fraction} ${ui(currency)}`;
    }
    const metrics = [
      [nav("vehicles"), number.format(data.vehicleCount)],
      [nav("repairs"), number.format(data.repairs)],
      [ui("upcoming"), number.format(data.upcoming)],
      [ui("overdue"), number.format(data.overdue)],
      [nav("expenses"), money(data.totalRials)],
      [ui("expiringDocuments"), number.format(data.documents)],
      [ui("favoriteMechanics"), number.format(data.favorites)],
    ];
    const maximum = data.months.reduce((max, month) => month.totalRials > max ? month.totalRials : max, BigInt(1));
    return (
      <div className="space-y-6">
        <PageHeading>{nav("dashboard")}</PageHeading>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {metrics.map(([label, value]) => (
            <div key={label} className="rounded-xl bg-white p-4">
              <dt className="text-sm text-slate-600">{label}</dt>
              <dd className="mt-2 text-xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <section className="rounded-xl bg-white p-5">
          <h2 className="font-bold">{ui("monthlyExpenses")}</h2>
          {data.months.length ? (
            <ul className="mt-4 space-y-3">
              {data.months.map(({ month, totalRials }) => (
                <li key={month}>
                  <span>{date.format(new Date(`${month}-15T00:00:00Z`))} · {money(totalRials)}</span>
                  <div aria-hidden className="mt-1 h-2 rounded bg-orange-600" style={{ width: `${Number(totalRials * BigInt(100) / maximum)}%` }} />
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm text-slate-600">{ui("noExpenses")}</p>}
        </section>
        <section className="rounded-xl bg-white p-5">
          <h2 className="font-bold">{ui("garage")}</h2>
          {data.recent.length ? (
            <ul className="mt-3 divide-y divide-slate-200">
              {data.recent.map((vehicle) => (
                <li key={vehicle.id}><Link className="block py-3" href={`/vehicles/${vehicle.id}`}>{vehicle.name} · {number.format(vehicle.mileage)} {ui("km")}</Link></li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm text-slate-600">{ui("noVehicles")}</p>}
        </section>
        <section className="rounded-xl bg-white p-5">
          <h2 className="font-bold">{ui("recentRepairs")}</h2>
          {data.recentRepairs.length ? (
            <ul className="mt-3 divide-y divide-slate-200">
              {data.recentRepairs.map((repair) => (
                <li key={repair.id} className="py-3">
                  {repair.title} · {repair.vehicle} · {date.format(new Date(`${repair.openedOn}T00:00:00Z`))}
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm text-slate-600">{ui("noRepairs")}</p>}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeading>{nav("dashboard")}</PageHeading>
      <section className="rounded-2xl bg-[var(--graphite)] p-6 text-white sm:p-9">
        <h2 className="text-xl font-bold">{ui("garage")}</h2>
        <p className="mt-3 max-w-lg text-sm leading-7 text-slate-200">{ui("dashboard")}</p>
        <Link href="/login" className="mt-6 inline-block rounded-lg bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-slate-950">
          {ui("login")}
        </Link>
      </section>
    </div>
  );
}
