import { SearchableRecords, type ListSearch } from "@/components/searchable-records";
import { ArrowDownRight, CarFront, Gauge, Plus } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { PageHeading } from "@/components/page-heading";
import { Link } from "@/i18n/navigation";
import type { listVehicles } from "./server/vehicles";
import { VehicleCover } from "./vehicle-cover";

export async function VehicleGarage({ vehicles, search }: { search?: ListSearch; vehicles: Awaited<ReturnType<typeof listVehicles>> }) {
  const [nav, t, format] = await Promise.all([getTranslations("nav"), getTranslations("ui"), getFormatter()]);
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <PageHeading>{nav("vehicles")}</PageHeading>
          <p className="text-sm text-slate-600">{t("garageDescription")}</p>
        </div>
        {vehicles.length > 0 && <AddVehicle label={t("addVehicle")} />}
      </header>
      {vehicles.length === 0 ? (
        <section className="grid justify-items-center gap-4 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
          <div className="rounded-2xl bg-orange-50 p-4 text-orange-800"><CarFront aria-hidden="true" /></div>
          <h2 className="text-lg font-semibold">{t("noVehicles")}</h2>
          <AddVehicle label={t("addVehicle")} />
        </section>
      ) : (
        <SearchableRecords records={vehicles} search={search} day={(vehicle) => vehicle.createdAt.toISOString().slice(0, 10)} keywords={(record) => [record.name, record.make, record.model, record.plate, record.modelYear, record.currentMileage]} empty={null}>
          {(visible) => <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {visible.map((vehicle) => (
              <li key={vehicle.id} className="min-w-0">
                <Link href={`/vehicles/${vehicle.id}`} aria-label={vehicle.name}
                  className="block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-orange-400 hover:shadow-md motion-reduce:transition-none">
                  <VehicleCover {...vehicle} />
                  <div className="space-y-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="break-words text-xl font-bold"><bdi>{vehicle.name}</bdi></h2>
                        <p className="mt-1 break-words text-sm text-slate-600"><bdi>{vehicle.make} {vehicle.model}</bdi></p>
                      </div>
                      <ArrowDownRight aria-hidden="true" className="shrink-0 text-orange-800 rtl:-scale-x-100" size={20} />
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
