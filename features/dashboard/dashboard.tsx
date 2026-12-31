import { BarChart3, CalendarCheck, CalendarDays, CarFront, ChevronRight, Coins, FileClock, LayoutDashboard, MapPin, Plus, Wrench } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageHeading } from "@/components/page-heading";
import { WorkspaceMetrics, type WorkspaceMetric } from "@/components/workspace-metrics";
import { WorkspaceSectionTitle } from "@/components/workspace-section-title";
import { Landing } from "@/features/demo/landing";
import { displayExpenseAmount } from "@/features/expenses/money";
import { readPreferences } from "@/features/settings/server/preferences";
import { vehicleSectionPath } from "@/features/vehicles/profile/sections";
import { VehicleListRow } from "@/features/vehicles/vehicle-list-row";
import { Link } from "@/i18n/navigation";
import { readDashboard } from "./server/summary";

const rowStyle = "grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-slate-200 bg-white/70 px-2.5 py-2 hover:border-orange-300 hover:bg-orange-50/60 sm:grid-cols-[minmax(0,1fr)_auto_1.25rem] sm:gap-4";
const chip = "inline-flex items-center gap-1.5 rounded-lg bg-[#edf1fa] px-2 py-1 text-xs font-medium text-slate-700";

export async function Dashboard({ userId, locale }: { userId?: string; locale: "fa" | "en" }) {
  if (!userId) return <Landing />;

  const [nav, ui, data, preferences] = await Promise.all([
    getTranslations("nav"), getTranslations("ui"), readDashboard(userId), readPreferences(userId, locale),
  ]);
  const number = new Intl.NumberFormat(locale);
  const calendar = preferences.calendar === "jalali" ? "persian" : "gregory";
  const monthFormat = new Intl.DateTimeFormat(locale, { calendar, month: "short", year: "numeric", timeZone: "UTC" });
  const date = new Intl.DateTimeFormat(locale, { calendar, dateStyle: "medium", timeZone: "UTC" });
  const currency = preferences.currencyDisplay;
  const money = (rials: bigint) => `${displayExpenseAmount(rials, currency, locale)} ${ui(currency)}`;
  const metrics: WorkspaceMetric[] = [
    { label: nav("vehicles"), value: number.format(data.vehicleCount), icon: CarFront, tone: "blue" },
    { label: nav("repairs"), value: number.format(data.repairs), icon: Wrench, tone: "orange" },
    { label: ui("upcoming"), value: number.format(data.upcoming), icon: CalendarDays, tone: "blue" },
    { label: ui("overdue"), value: number.format(data.overdue), icon: CalendarCheck, tone: "violet" },
    { label: nav("expenses"), value: money(data.totalRials), icon: Coins, tone: "green" },
    { label: ui("expiringDocuments"), value: number.format(data.documents), icon: FileClock, tone: "violet" },
    { label: ui("favoriteMechanics"), value: number.format(data.favorites), icon: MapPin, tone: "green" },
  ];
  const maximum = data.months.reduce((max, month) => month.totalRials > max ? month.totalRials : max, BigInt(1));

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2.5">
        <LayoutDashboard aria-hidden="true" size={27} className="text-orange-700" />
        <PageHeading>{nav("dashboard")}</PageHeading>
      </div>
      <WorkspaceMetrics metrics={metrics} />
      <section className="workspace-panel space-y-4 p-4 sm:p-5">
        <WorkspaceSectionTitle icon={BarChart3}>{ui("monthlyExpenses")}</WorkspaceSectionTitle>
        {data.months.length ? (
          <ul className="space-y-2.5">
            {data.months.map(({ month, totalRials }) => (
              <li key={month} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 text-sm sm:grid-cols-[6rem_9rem_minmax(0,1fr)]">
                <span className="font-semibold">{monthFormat.format(new Date(`${month}-15T00:00:00Z`))}</span>
                <span className={chip}><bdi>{money(totalRials)}</bdi></span>
                <div aria-hidden="true" className="col-span-2 h-2.5 overflow-hidden rounded-full bg-[#e6ecf9] sm:col-span-1">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#ffab5c] to-[#f97316] rtl:bg-gradient-to-l"
                    style={{ width: `${Number(totalRials * BigInt(100) / maximum)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-600">{ui("noExpenses")}</p>}
      </section>
      <section className="workspace-panel space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <WorkspaceSectionTitle icon={CarFront}>{ui("garage")}</WorkspaceSectionTitle>
          <Link href="/vehicles/new" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-orange-400 bg-white/70 px-3 text-sm font-bold text-orange-900 hover:bg-orange-50">
            <Plus aria-hidden="true" size={17} />{ui("addVehicle")}
          </Link>
        </div>
        {data.recent.length ? (
          <ul className="space-y-1">
            {data.recent.map((vehicle) => <VehicleListRow key={vehicle.id} vehicle={vehicle} href={`/vehicles/${vehicle.id}`}
              mileage={`${number.format(vehicle.mileage)} ${ui("km")}`} />)}
          </ul>
        ) : <p className="text-sm text-slate-600">{ui("noVehicles")}</p>}
      </section>
      <section className="workspace-panel space-y-3 p-4 sm:p-5">
        <WorkspaceSectionTitle icon={Wrench}>{ui("recentRepairs")}</WorkspaceSectionTitle>
        {data.recentRepairs.length ? (
          <ul className="space-y-1">
            {data.recentRepairs.map((repair) => (
              <li key={repair.id}>
                <Link className={rowStyle} href={vehicleSectionPath(repair.vehicleId, "repairs")}>
                  <span className="min-w-0 break-words text-sm"><bdi className="font-semibold">{repair.title}</bdi>{" · "}<bdi className="text-slate-600">{repair.vehicle}</bdi></span>
                  <time className={chip} dateTime={repair.openedOn}>{date.format(new Date(`${repair.openedOn}T00:00:00Z`))}</time>
                  <ChevronRight size={16} aria-hidden="true" className="hidden rtl:rotate-180 sm:block" />
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-600">{ui("noRepairs")}</p>}
      </section>
    </div>
  );
}
