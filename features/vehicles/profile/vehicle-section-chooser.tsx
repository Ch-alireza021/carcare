import { CarFront, Plus } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { SearchableRecords, type ListSearch } from "@/components/searchable-records";
import { WorkspaceSectionTitle } from "@/components/workspace-section-title";
import { getCurrentUser } from "@/features/auth/server/session";
import { WorkspacePageBanner } from "@/features/navigation/workspace-page-banner";
import { Link } from "@/i18n/navigation";
import { listVehicles } from "../server/vehicles";
import { VehicleListRow } from "../vehicle-list-row";
import { vehicleSectionPath } from "./sections";

export async function VehicleSectionChooser({ locale, section, search }: {
  locale: string; section: "repairs" | "maintenance" | "parts" | "documents"; search: ListSearch;
}) {
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const [ui, t, format, vehicles] = await Promise.all([
    getTranslations("ui"), getTranslations("vehicleWorkspace"), getFormatter(), listVehicles(user.id),
  ]);
  const makes = [...new Set(vehicles.map(({ make }) => make))].sort((a, b) => a.localeCompare(b, locale));
  return (
    <div className="space-y-5">
      <WorkspacePageBanner section={section} description={t(section)} />
      <section className="workspace-panel space-y-3 p-4 sm:p-5">
        <WorkspaceSectionTitle icon={CarFront}>{ui("chooseVehicle")}</WorkspaceSectionTitle>
        <SearchableRecords records={vehicles} search={search}
          toolbar={vehicles.length ? { searchLabel: t("search"), embedded: true } : undefined}
          day={(vehicle) => vehicle.createdAt.toISOString().slice(0, 10)}
          category={{ label: ui("make"), options: makes.map((value) => ({ value, label: value })), values: ({ make }) => [make] }}
          keywords={(vehicle) => [vehicle.name, vehicle.make, vehicle.model, vehicle.plate, vehicle.currentMileage]}
          empty={<Link href="/vehicles/new" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-orange-400 bg-white/70 px-3 text-sm font-bold text-orange-900 hover:bg-orange-50">
            <Plus size={17} aria-hidden="true" />{ui("addVehicle")}
          </Link>}>
          {(visible) => <ul className="space-y-2 sm:space-y-1">
            {visible.map((vehicle) => <VehicleListRow key={vehicle.id} vehicle={vehicle}
              href={vehicleSectionPath(vehicle.id, section)} mileage={`${format.number(vehicle.currentMileage)} ${ui("km")}`} />)}
          </ul>}
        </SearchableRecords>
      </section>
    </div>
  );
}
