import { SearchableRecords, type ListSearch } from "@/components/searchable-records";
import { ArrowUpRight, CarFront, Gauge, Plus, Wrench } from "lucide-react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { WorkspacePageBanner } from "@/features/navigation/workspace-page-banner";
import { Link } from "@/i18n/navigation";
import type { listGarageVehicles } from "./server/vehicles";
import { VehicleCover } from "./vehicle-cover";

export async function VehicleGarage({ vehicles, search }: { search?: ListSearch; vehicles: Awaited<ReturnType<typeof listGarageVehicles>> }) {
  const [t, labels, format, locale] = await Promise.all([getTranslations("ui"), getTranslations("vehicleWorkspace"), getFormatter(), getLocale()]);
  const makes = [...new Set(vehicles.map(({ make }) => make))].sort((a, b) => a.localeCompare(b, locale));
  return (
    <div className="space-y-6">
      <WorkspacePageBanner section="vehicles" description={t("garageDescription")} />
      {vehicles.length === 0 ? (
        <section className="workspace-panel grid justify-items-center gap-4 px-5 py-14 text-center">
          <div className="rounded-2xl bg-orange-50 p-4 text-orange-800"><CarFront aria-hidden="true" /></div>
          <h2 className="text-lg font-semibold">{t("noVehicles")}</h2>
          <AddVehicle label={t("addVehicle")} />
        </section>
      ) : (
        <SearchableRecords records={vehicles} search={search}
          toolbar={{ searchLabel: labels("search"), action: <AddVehicle label={t("addVehicle")} /> }}
          day={(vehicle) => vehicle.createdAt.toISOString().slice(0, 10)}
          category={{ label: t("make"), options: makes.map((value) => ({ value, label: value })), values: ({ make }) => [make] }}
          keywords={(record) => [record.name, record.make, record.model, record.plate, record.modelYear, record.currentMileage]} empty={null}>
          {(visible) => <ul className="grid gap-4 sm:grid-cols-2 lg:gap-5">
            {visible.map((vehicle) => (
              <li key={vehicle.id} className="min-w-0">
                <Link href={`/vehicles/${vehicle.id}`} aria-label={vehicle.name}
                  className="workspace-panel group block h-full overflow-hidden transition-colors hover:border-orange-500 focus-visible:border-orange-500 motion-reduce:transition-none">
                  <div className="relative">
                    <VehicleCover {...vehicle} wide />
                    {vehicle.serviceCount > 0 && <span className="absolute end-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-slate-950/85 px-2.5 py-1 text-xs font-semibold text-white">
                      <Wrench size={14} aria-hidden="true" />{labels("serviceCount", { count: vehicle.serviceCount })}
                    </span>}
                  </div>
                  <div className="space-y-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="break-words text-xl font-bold"><bdi>{vehicle.name}</bdi></h2>
                        <p className="mt-1 break-words text-sm text-slate-600"><bdi>{vehicle.make} {vehicle.model}</bdi></p>
                      </div>
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-200/75 text-slate-800 group-hover:bg-orange-100 group-hover:text-orange-900">
                        <ArrowUpRight aria-hidden="true" className="rtl:-scale-x-100" size={18} />
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-sm">
                      <span className="inline-flex items-center gap-2"><Gauge aria-hidden="true" size={16} /> {format.number(vehicle.currentMileage)} {t("km")}</span>
                      {vehicle.plate && <bdi className="max-w-full break-all rounded-md bg-slate-100 px-2 py-1 font-medium">{vehicle.plate}</bdi>}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>}
        </SearchableRecords>
      )}
    </div>
  );
}

function AddVehicle({ label }: { label: string }) {
  return <Link href="/vehicles/new" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 font-semibold"><Plus aria-hidden="true" size={20} />{label}</Link>;
}
