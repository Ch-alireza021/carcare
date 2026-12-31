import { ArrowUpRight, CalendarDays, Gauge, History, Wrench } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ListPagination } from "@/components/list-pagination";
import { RecordFilterPanel } from "@/components/record-filter-panel";
import { RecordFilterForm } from "@/components/record-filter-form";
import { Link } from "@/i18n/navigation";
import { readPreferences } from "@/features/settings/server/preferences";
import { listVehicleActivity } from "../server/activity";
import { activityKinds, activityPageSize, type ActivityFilters } from "./activity-filters";
import { vehicleSectionPath } from "./sections";

const icons = { odometer: Gauge, repairs: Wrench, maintenance: CalendarDays };

export async function VehicleActivity({ userId, vehicleId, locale, filters }: {
  userId: string; vehicleId: string; locale: "fa" | "en"; filters: ActivityFilters;
}) {
  const [ui, t, events, preferences] = await Promise.all([
    getTranslations("ui"), getTranslations("activity"),
    listVehicleActivity(userId, vehicleId, filters), readPreferences(userId, locale),
  ]);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", calendar: preferences.calendar === "jalali" ? "persian" : "gregory", timeZone: "UTC",
  });
  const number = new Intl.NumberFormat(locale);
  const { page, ...values } = filters;
  const hasFilters = Object.values(values).some(Boolean);

  function pageHref(target: number) {
    const query = new URLSearchParams(Object.entries(values).filter(([, value]) => value));
    if (target > 1) query.set("page", String(target));
    return `?${query}#vehicle-activity`;
  }

  return (
    <section id="vehicle-activity" aria-labelledby="vehicle-activity-title"
      className="scroll-mt-4 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-orange-100 text-orange-900">
          <History size={21} aria-hidden="true" />
        </span>
        <h2 id="vehicle-activity-title" className="text-lg font-bold">{ui("vehicleActivity")}</h2>
      </div>
      <RecordFilterPanel key={JSON.stringify(values)} label={t("filters")}>
        <RecordFilterForm entries={[]} label={t("filters")}
          search={{ name: "q", value: filters.q, label: t("search"), placeholder: t("searchPlaceholder") }}
          dates={{ from: filters.from, to: filters.to, fromName: "from", toName: "to" }}
          category={{ name: "kind", value: filters.kind, label: t("type"), allLabel: t("allTypes"),
            options: activityKinds.map((value) => ({ value, label: t(value) })) }} />
      </RecordFilterPanel>
      {!events.length ? (
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-600">
          {hasFilters || page > 1 ? t("noMatches") : ui("noVehicleActivity")}
        </p>
      ) : (
        <ol className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200">
          {events.slice(0, activityPageSize).map((event) => {
            const Icon = icons[event.kind];
            const title = event.kind === "odometer" ? `${number.format(Number(event.en))} ${ui("km")}` : event[locale];
            return (
              <li key={`${event.kind}-${event.id}`}>
                <Link href={vehicleSectionPath(vehicleId, event.kind)}
                  className="group flex items-center gap-3 px-3 py-3 hover:bg-slate-50 focus-visible:outline-offset-[-3px] sm:px-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-700">
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <div className="grid min-w-0 flex-1 gap-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-600">{t(event.kind)}</p>
                      <p className="break-words text-sm font-semibold group-hover:underline"><bdi>{title}</bdi></p>
                    </div>
                    <time dateTime={event.day} className="text-xs text-slate-600 sm:text-sm">
                      {date.format(new Date(`${event.day}T00:00:00Z`))}
                    </time>
                  </div>
                  <ArrowUpRight size={16} aria-hidden="true" className="shrink-0 text-slate-600 rtl:-scale-x-100" />
                </Link>
              </li>
            );
          })}
        </ol>
      )}
      <ListPagination label={t("pagination")} status={t("page", { page: number.format(page) })}
        previous={page > 1 ? { href: pageHref(page - 1), label: t("previous") } : undefined}
        next={events.length > activityPageSize ? { href: pageHref(page + 1), label: t("next") } : undefined} />
    </section>
  );
}
