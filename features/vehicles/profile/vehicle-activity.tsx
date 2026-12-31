import { CalendarDays, ChevronRight, Gauge, History, Wrench } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ListPagination } from "@/components/list-pagination";
import { RecordFilterPanel } from "@/components/record-filter-panel";
import { RecordFilterForm } from "@/components/record-filter-form";
import { RecordQuickSearch } from "@/components/record-quick-search";
import { WorkspaceSectionTitle } from "@/components/workspace-section-title";
import { Link } from "@/i18n/navigation";
import { readPreferences } from "@/features/settings/server/preferences";
import { listVehicleActivity } from "../server/activity";
import { activityKinds, type ActivityFilters } from "./activity-filters";
import { vehicleSectionPath } from "./sections";

const icons = { odometer: Gauge, repairs: Wrench, maintenance: CalendarDays };
const tones = {
  odometer: "bg-violet-100 text-violet-900",
  repairs: "bg-orange-100 text-orange-900",
  maintenance: "bg-blue-100 text-blue-900",
};

export async function VehicleActivity({ userId, vehicleId, locale, filters }: {
  userId: string; vehicleId: string; locale: "fa" | "en"; filters: ActivityFilters;
}) {
  const [ui, t, { events, page, pages }, preferences] = await Promise.all([
    getTranslations("ui"), getTranslations("activity"),
    listVehicleActivity(userId, vehicleId, filters), readPreferences(userId, locale),
  ]);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", calendar: preferences.calendar === "jalali" ? "persian" : "gregory", timeZone: "UTC",
  });
  const number = new Intl.NumberFormat(locale);
  const { q, from, to, kind } = filters;
  const values = { q, from, to, kind };
  const hasFilters = Object.values(values).some(Boolean);

  const query = new URLSearchParams(Object.entries(values).filter(([, value]) => value));

  return (
    <section id="vehicle-activity" aria-labelledby="vehicle-activity-title"
      className="workspace-panel scroll-mt-4 space-y-3 p-4 sm:p-5">
      <WorkspaceSectionTitle icon={History}><span id="vehicle-activity-title">{ui("vehicleActivity")}</span></WorkspaceSectionTitle>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <RecordQuickSearch value={q} label={t("quickSearch")} params={query} className="sm:max-w-sm" />
        <RecordFilterPanel key={JSON.stringify(values)} label={t("filters")} className="sm:open:col-span-full">
          <RecordFilterForm entries={[]} label={t("filters")}
            search={{ name: "q", value: filters.q, label: t("search"), placeholder: t("searchPlaceholder") }}
            dates={{ from: filters.from, to: filters.to, fromName: "from", toName: "to" }}
            category={{ name: "kind", value: filters.kind, label: t("type"), allLabel: t("allTypes"),
              options: activityKinds.map((value) => ({ value, label: t(value) })) }} />
        </RecordFilterPanel>
      </div>
      {!events.length ? (
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-600">
          {hasFilters ? t("noMatches") : ui("noVehicleActivity")}
        </p>
      ) : (
        <ol className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200">
          {events.map((event) => {
            const Icon = icons[event.kind];
            const title = event.kind === "odometer" ? `${number.format(Number(event.en))} ${ui("km")}` : event[locale];
            return (
              <li key={`${event.kind}-${event.id}`}>
                <Link href={vehicleSectionPath(vehicleId, event.kind)}
                  className="group flex items-center gap-2.5 bg-white/65 px-3 py-2 hover:bg-orange-50/60 focus-visible:outline-offset-[-3px] sm:px-4">
                  <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${tones[event.kind]}`}>
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <div className="grid min-w-0 flex-1 gap-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <p className={`rounded-md px-2 py-0.5 text-xs font-semibold ${tones[event.kind]}`}>{t(event.kind)}</p>
                      <p className="break-words text-sm font-semibold group-hover:underline"><bdi>{title}</bdi></p>
                    </div>
                    <time dateTime={event.day} className="flex items-center gap-1.5 text-xs text-slate-700 sm:text-sm">
                      <CalendarDays size={15} aria-hidden="true" />
                      {date.format(new Date(`${event.day}T00:00:00Z`))}
                    </time>
                  </div>
                  <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-slate-600 rtl:rotate-180" />
                </Link>
              </li>
            );
          })}
        </ol>
      )}
      <ListPagination label={t("pagination")} page={page} total={pages} navigation={{ query: query.toString(), anchor: "vehicle-activity" }} />
    </section>
  );
}
